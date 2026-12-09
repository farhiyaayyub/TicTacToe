/* =====================================================================
 GameController.js - the game flow, the state and the sync between players

 Keeps the state (role, phase, board, round, scores) and sends a "change"
 event whenever it changes, so main.js can redraw the page.
 Handles create / join / watch / leave, moves, play again and restart.
 Asks the server every second (polling) so both windows stay in sync, and
 ends the game when the opponent leaves or closes the tab.
 ===================================================================== */

import {
  ERRORS,
  LOBBY_READY_MS,
  MARKS,
  MAX_FAILED_POLLS,
  MAX_MISSED_POLLS,
  MOVE_ERROR,
  OUTCOME,
  PHASES,
  POLL_INTERVAL_MS,
  RESULT_DELAY_MS,
  ROLES,
  SERVER_REPLY,
  TEXT,
} from "../utils/config.js";
import { GameRules, RoomKey } from "./GameRules.js";

const MOVE_MESSAGES = Object.freeze({
  [MOVE_ERROR.OVER]: TEXT.TOAST_OVER,
  [MOVE_ERROR.TURN]: TEXT.TOAST_NOT_YOUR_TURN,
  [MOVE_ERROR.TAKEN]: TEXT.TOAST_TAKEN,
});

export class GameController extends EventTarget {
  constructor(api) {
    super();
    this.api = api;
    this.state = this.createInitialState();
    this.pollTimer = null;
    this.pollRun = 0;
    this.failedPolls = 0;
    this.playerPolls = {
      [PHASES.LOBBY]: this.pollLobby,
      [PHASES.PLAYING]: this.pollRound,
      [PHASES.ROUND_OVER]: this.pollRound,
      [PHASES.REMATCH_WAIT]: this.pollNextRound,
      [PHASES.RESTART_WAIT]: this.pollNextRound,
    };
    this.spectatorPolls = {
      [PHASES.LOBBY]: this.pollSpectatorLobby,
      [PHASES.PLAYING]: this.pollSpectatorRound,
      [PHASES.ROUND_OVER]: this.pollSpectatorRound,
    };
    // Closing or reloading the tab counts as leaving, so the opponent is told.
    window.addEventListener("pagehide", () => this.releaseServerGames());
  }

  // =================================================================
  // State
  // =================================================================

  createInitialState() {
    const cells = GameRules.createEmptyBoard();
    return {
      role: ROLES.PLAYER,
      phase: PHASES.HOME,
      baseKey: "",
      round: 1,
      roundKey: "",
      myMark: null,
      cells,
      outcome: GameRules.getOutcome(cells),
      score: { [MARKS.X]: 0, [MARKS.O]: 0, draws: 0 },
      lobbyReady: false,
      resultVisible: false,
      isSending: false,
      missedPolls: 0,
    };
  }

  getState() {
    return this.state;
  }

  setState(changes) {
    this.state = { ...this.state, ...changes };
    this.emit("change", this.state);
  }

  emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }

  notify(message, type = "info") {
    this.emit("toast", { message, type });
  }

  getNextRoundKey() {
    return RoomKey.forRound(this.state.baseKey, this.state.round + 1);
  }

  // A server reply can arrive late; it only counts if we are still on the same round and phase.
  isStillOn(roundKey, phase) {
    return this.state.roundKey === roundKey && this.state.phase === phase;
  }

  // =================================================================
  // Create / join / watch / leave
  // =================================================================

  async createRoom(key) {
    const reply = await this.api.createGame(key);
    if (reply === SERVER_REPLY.ALREADY_STARTED) {
      throw new Error(ERRORS.KEY_IN_USE);
    }
    this.assertMark(reply);
    this.startSession(ROLES.PLAYER, key, reply);
    if (reply === MARKS.O) {
      this.notify(TEXT.TOAST_JOINED_EXISTING);
    }
  }

  // The server creates a game for an unknown key, so that game is deleted again right away.
  async joinRoom(key) {
    const reply = await this.api.createGame(key);
    if (reply === SERVER_REPLY.ALREADY_STARTED) {
      throw new Error(ERRORS.ROOM_FULL);
    }
    this.assertMark(reply);
    if (reply === MARKS.X) {
      await this.api.resetGame(key);
      throw new Error(ERRORS.NO_ROOM);
    }
    this.startSession(ROLES.PLAYER, key, MARKS.O);
  }

  // Spectators only read the board. They never create, move or reset anything.
  async watchRoom(key) {
    await this.api.getBoard(key);
    this.startSession(ROLES.SPECTATOR, key, null);
  }

  assertMark(reply) {
    if (reply !== MARKS.X && reply !== MARKS.O) {
      throw new Error(ERRORS.UNEXPECTED);
    }
  }

  startSession(role, key, myMark) {
    this.state = this.createInitialState();
    this.setState({ role, baseKey: key, roundKey: key, myMark, phase: PHASES.LOBBY });
    if (role === ROLES.PLAYER && myMark === MARKS.O) {
      this.showLobbyReady();
    }
    this.startPolling();
  }

  // Both players are in: show "Ready!" in the lobby for a moment, then the board.
  showLobbyReady() {
    const { roundKey } = this.state;
    this.setState({ lobbyReady: true });
    window.setTimeout(() => {
      if (this.isStillOn(roundKey, PHASES.LOBBY)) {
        this.setState({ phase: PHASES.PLAYING });
      }
    }, LOBBY_READY_MS);
  }

  leaveGame() {
    this.stopPolling();
    this.releaseServerGames();
    this.state = this.createInitialState();
    this.setState({});
  }

  // Deletes every round of this room on the server, so the opponent sees that we left
  // and the room code can be used again.
  releaseServerGames() {
    const { role, phase, baseKey, round } = this.state;
    if (role !== ROLES.PLAYER || phase === PHASES.HOME) {
      return;
    }
    for (let r = 1; r <= round + 1; r += 1) {
      this.api.resetGameOnExit(RoomKey.forRound(baseKey, r));
    }
  }

  // The opponent left: stop syncing and show the "Opponent left" pop-up.
  endSession() {
    this.stopPolling();
    this.releaseServerGames();
    this.setState({ phase: PHASES.ENDED, resultVisible: false });
  }

  // =================================================================
  // Playing a round
  // =================================================================

  enterRound(round) {
    const cells = GameRules.createEmptyBoard();
    this.setState({
      round,
      roundKey: RoomKey.forRound(this.state.baseKey, round),
      phase: PHASES.PLAYING,
      cells,
      outcome: GameRules.getOutcome(cells),
      resultVisible: false,
      missedPolls: 0,
    });
  }

  // Checks the move on this side first (turn, empty square), then sends it to the server.
  async playCell(index) {
    const { role, phase, isSending, cells, myMark, roundKey } = this.state;
    if (role !== ROLES.PLAYER || isSending || phase === PHASES.LOBBY) {
      return;
    }
    const error = GameRules.getMoveError(cells, index, myMark);
    if (error || phase !== PHASES.PLAYING) {
      this.emit("reject", { index, message: MOVE_MESSAGES[error || MOVE_ERROR.OVER] });
      return;
    }
    this.setState({ isSending: true });
    try {
      const { x, y } = GameRules.toCoordinates(index);
      const reply = await this.api.move(roundKey, myMark, x, y);
      this.handleMoveReply(reply, index, roundKey);
    } catch (requestError) {
      this.notify(requestError.message, "error");
    } finally {
      this.setState({ isSending: false });
    }
  }

  handleMoveReply(reply, index, roundKey) {
    if (!this.isStillOn(roundKey, PHASES.PLAYING)) {
      return;
    }
    if (reply === SERVER_REPLY.TAKEN) {
      this.emit("reject", { index, message: TEXT.TOAST_TAKEN });
      return;
    }
    this.applyBoard(GameRules.parseBoard(reply));
  }

  // Shows a board from the server and ends the round on a win or a draw.
  applyBoard(cells) {
    if (!cells || GameRules.isSameBoard(cells, this.state.cells)) {
      return;
    }
    const outcome = GameRules.getOutcome(cells);
    const wasPlaying = this.state.phase === PHASES.PLAYING;
    this.setState({ cells, outcome });
    if (wasPlaying && outcome.status !== OUTCOME.PLAYING) {
      this.finishRound(outcome);
    }
  }

  // Adds the result to the scoreboard, then opens the result pop-up after a short pause
  // so both players can see the winning line first.
  finishRound(outcome) {
    const score = { ...this.state.score };
    if (outcome.status === OUTCOME.DRAW) {
      score.draws += 1;
    } else {
      score[outcome.mark] += 1;
    }
    this.setState({ phase: PHASES.ROUND_OVER, score, resultVisible: false });
    const { roundKey } = this.state;
    window.setTimeout(() => {
      if (this.isStillOn(roundKey, PHASES.ROUND_OVER)) {
        this.setState({ resultVisible: true });
      }
    }, RESULT_DELAY_MS);
  }

  // =================================================================
  // Play again / restart
  // =================================================================

  // After a win or draw. The first player to press it creates the next round and waits.
  async playAgain() {
    if (this.state.phase !== PHASES.ROUND_OVER) {
      return;
    }
    const reply = await this.api.createGame(this.getNextRoundKey());
    if (reply === MARKS.X) {
      this.setState({ phase: PHASES.REMATCH_WAIT, resultVisible: false, missedPolls: 0 });
      return;
    }
    if (reply === MARKS.O) {
      this.enterRound(this.state.round + 1);
      return;
    }
    throw new Error(ERRORS.UNEXPECTED);
  }

  // During a round: open the next round, then delete the current one.
  // The opponent sees the current round disappear and joins the next one (handleRoundGone).
  async restartRound() {
    const { role, phase, roundKey, round } = this.state;
    if (role !== ROLES.PLAYER || phase !== PHASES.PLAYING) {
      return;
    }
    this.setState({ phase: PHASES.RESTART_WAIT, missedPolls: 0 });
    try {
      const reply = await this.api.createGame(this.getNextRoundKey());
      if (reply === MARKS.O) {
        this.enterRound(round + 1);
        return;
      }
      await this.api.resetGame(roundKey);
    } catch (error) {
      this.setState({ phase: PHASES.PLAYING });
      throw error;
    }
  }

  // =================================================================
  // Sync: ask the server every second, depending on role and phase
  // =================================================================

  startPolling() {
    this.stopPolling();
    this.failedPolls = 0;
    this.schedulePoll(this.pollRun);
  }

  stopPolling() {
    this.pollRun += 1;
    window.clearTimeout(this.pollTimer);
  }

  // The next poll is planned only after the current one finished, so requests never overlap.
  schedulePoll(run) {
    this.pollTimer = window.setTimeout(() => this.runPoll(run), POLL_INTERVAL_MS);
  }

  async runPoll(run) {
    if (run !== this.pollRun) {
      return;
    }
    const polls = this.state.role === ROLES.SPECTATOR ? this.spectatorPolls : this.playerPolls;
    const poll = polls[this.state.phase];
    try {
      if (poll) {
        await poll.call(this);
      }
      this.markPollSuccess();
    } catch (error) {
      this.markPollFailure();
    }
    if (run === this.pollRun) {
      this.schedulePoll(run);
    }
  }

  markPollSuccess() {
    if (this.failedPolls >= MAX_FAILED_POLLS) {
      this.notify(TEXT.TOAST_CONNECTION_BACK);
    }
    this.failedPolls = 0;
  }

  markPollFailure() {
    this.failedPolls += 1;
    if (this.failedPolls === MAX_FAILED_POLLS) {
      this.notify(TEXT.TOAST_CONNECTION_LOST, "error");
    }
  }

  countMissedPoll() {
    const missedPolls = this.state.missedPolls + 1;
    if (missedPolls >= MAX_MISSED_POLLS) {
      this.endSession();
      return;
    }
    this.setState({ missedPolls });
  }

  // ---- Player polls -------------------------------------------------

  // Room creator in the lobby: the game starts once the server says two players are in.
  async pollLobby() {
    const { roundKey, lobbyReady } = this.state;
    if (lobbyReady) {
      return;
    }
    const started = await this.api.isGameStarted(roundKey);
    if (started && this.isStillOn(roundKey, PHASES.LOBBY)) {
      this.showLobbyReady();
    }
  }

  // During and after a round: show new moves, and notice when the round's game is gone.
  async pollRound() {
    const { roundKey, phase } = this.state;
    const reply = await this.api.getBoard(roundKey);
    if (!this.isStillOn(roundKey, phase)) {
      return;
    }
    if (reply === SERVER_REPLY.NOT_STARTED) {
      await this.handleRoundGone();
      return;
    }
    this.applyBoard(GameRules.parseBoard(reply));
  }

  // The round's game was deleted. If the opponent is waiting in the next round they pressed
  // Restart, so we join them. If nobody is there, the opponent left the game.
  async handleRoundGone() {
    const nextKey = this.getNextRoundKey();
    const reply = await this.api.createGame(nextKey);
    if (reply === MARKS.O) {
      this.enterRound(this.state.round + 1);
      this.notify(TEXT.TOAST_RESTARTED);
      return;
    }
    if (reply === MARKS.X) {
      await this.api.resetGame(nextKey);
    }
    this.endSession();
  }

  // I pressed Play again or Restart: wait for the opponent to join the next round.
  async pollNextRound() {
    const { roundKey, phase } = this.state;
    const started = await this.api.isGameStarted(this.getNextRoundKey());
    if (!this.isStillOn(roundKey, phase)) {
      return;
    }
    if (started) {
      this.enterRound(this.state.round + 1);
      return;
    }
    if (phase === PHASES.RESTART_WAIT) {
      this.countMissedPoll();
      return;
    }
    // Still waiting after Play again: if the finished round is gone, the opponent left.
    const reply = await this.api.getBoard(roundKey);
    if (this.isStillOn(roundKey, phase) && reply === SERVER_REPLY.NOT_STARTED) {
      this.endSession();
    }
  }

  // ---- Spectator polls ----------------------------------------------

  async pollSpectatorLobby() {
    const { roundKey } = this.state;
    const cells = GameRules.parseBoard(await this.api.getBoard(roundKey));
    if (cells && this.isStillOn(roundKey, PHASES.LOBBY)) {
      this.setState({ phase: PHASES.PLAYING });
      this.applyBoard(cells);
    }
  }

  // Watches the current round, and follows the players into the next round
  // (after Play again or Restart).
  async pollSpectatorRound() {
    const { roundKey, phase } = this.state;
    if (phase === PHASES.PLAYING) {
      const cells = GameRules.parseBoard(await this.api.getBoard(roundKey));
      if (cells && this.isStillOn(roundKey, phase)) {
        this.applyBoard(cells);
        return;
      }
    }
    const nextCells = GameRules.parseBoard(await this.api.getBoard(this.getNextRoundKey()));
    if (!this.isStillOn(roundKey, phase)) {
      return;
    }
    if (nextCells) {
      this.enterRound(this.state.round + 1);
      this.applyBoard(nextCells);
      return;
    }
    await this.checkSpectatedRoundGone(roundKey, phase);
  }

  async checkSpectatedRoundGone(roundKey, phase) {
    if (phase === PHASES.PLAYING) {
      this.countMissedPoll();
      return;
    }
    const reply = await this.api.getBoard(roundKey);
    if (this.isStillOn(roundKey, phase) && reply === SERVER_REPLY.NOT_STARTED) {
      this.endSession();
    }
  }
}