import {
  AWAY_AFTER_MS,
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
  RETURN_LIMIT_MS,
  ROLES,
  SERVER_REPLY,
  TEXT,
} from "../utils/config.js?v=20261210d";
import { GameRules, RoomKey } from "./GameRules.js?v=20261210d";
import { SessionStore } from "./SessionStore.js?v=20261210d";

// Phases a refreshed or reopened tab can go back to.
const RESUMABLE_PHASES = [
  PHASES.LOBBY,
  PHASES.PLAYING,
  PHASES.ROUND_OVER,
  PHASES.REMATCH_WAIT,
  PHASES.RESTART_WAIT,
];

// Phases where both players are in the room, so each one sends a heartbeat.
const HEARTBEAT_PHASES = [
  PHASES.PLAYING,
  PHASES.ROUND_OVER,
  PHASES.REMATCH_WAIT,
  PHASES.RESTART_WAIT,
];

// The heartbeat fills its own small board one square per poll, in this order.
// The full board is a draw, so the server never sees a finished game; then it starts over.
const HEARTBEAT_MOVES = [
  [0, MARKS.X], [1, MARKS.O], [2, MARKS.X], [4, MARKS.O], [3, MARKS.X],
  [5, MARKS.O], [7, MARKS.X], [6, MARKS.O], [8, MARKS.X],
];

// How many rounds a new spectator looks through to find the one being played.
const MAX_WATCH_ROUNDS = 20;

const MOVE_MESSAGES = Object.freeze({
  [MOVE_ERROR.OVER]: TEXT.TOAST_OVER,
  [MOVE_ERROR.TURN]: TEXT.TOAST_NOT_YOUR_TURN,
  [MOVE_ERROR.TAKEN]: TEXT.TOAST_TAKEN,
});

export class GameController extends EventTarget {
  /** @param {import("./ApiService.js").ApiService} api */
  constructor(api) {
    super();
    this.api = api;
    this.state = this.createInitialState();
    this.pollTimer = null;
    this.pollRun = 0;
    this.failedPolls = 0;
    this.heartbeatOn = false;
    this.beat = 0;
    this.opponentBeat = null;
    this.opponentSeenAt = 0;
    this.awayDeadline = 0;
    this.hostBeat = null;
    this.hostSeenAt = 0;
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
    // Closing or reloading the tab is NOT leaving: the room stays, so the player can come back.
    window.addEventListener("pagehide", () => this.handlePageHide());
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
      opponentAway: false, // the opponent's heartbeat stopped
      awaySecondsLeft: 0, // countdown shown while the opponent is away
      awayExpired: false, // countdown finished: ask "keep waiting or leave?"
    };
  }

  getState() {
    return this.state;
  }

  setState(changes) {
    this.state = { ...this.state, ...changes };
    this.saveSession();
    this.emit("change", this.state);
  }

  // Remembers the game in the browser (SessionStore), or forgets it on the home page
  // and after the game ended.
  saveSession() {
    const { role, phase } = this.state;
    if (!RESUMABLE_PHASES.includes(phase)) {
      SessionStore.clearTab();
      return;
    }
    SessionStore.saveTab(this.state);
    if (role === ROLES.PLAYER) {
      SessionStore.saveSeat(this.state);
    }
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
    if (await this.rejoinSeat(key)) {
      return;
    }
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
    if (await this.rejoinSeat(key)) {
      return;
    }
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

  // A spectator can only watch a room that is really there: a round is being played,
  // or the room creator (X) is still waiting in the lobby.
  async watchRoom(key) {
    const live = await this.findLiveRound(key);
    if (!live && !(await this.isHostWaiting(key))) {
      throw new Error(ERRORS.NO_ROOM);
    }
    this.startSession(ROLES.SPECTATOR, key, null);
    if (live) {
      this.enterRound(live.round);
      this.applyBoard(live.cells);
    }
  }

  // The players may already be in a later round (after Play again / Restart), so look for
  // the newest round that has a board.
  async findLiveRound(key) {
    const rounds = Array.from({ length: MAX_WATCH_ROUNDS }, (_, i) => i + 1);
    const replies = await Promise.all(rounds.map((r) => this.api.getBoard(RoomKey.forRound(key, r))));
    for (let i = replies.length - 1; i >= 0; i -= 1) {
      const cells = GameRules.parseBoard(replies[i]);
      if (cells) {
        return { round: rounds[i], cells };
      }
    }
    return null;
  }

  // The room creator sends a heartbeat while waiting in the lobby. It is reset and made again
  // every few seconds, so one "not started" reply is checked once more.
  async isHostWaiting(key) {
    const hostKey = RoomKey.forHeartbeat(key, MARKS.X);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (GameRules.parseBoard(await this.api.getBoard(hostKey))) {
        return true;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 400));
    }
    return false;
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

  // ---- Coming back after a refresh or a closed tab ------------------

  // After a refresh (F5): this tab still remembers its game, so go straight back to it.
  resumeSavedSession() {
    const saved = SessionStore.loadTab();
    if (!saved || !saved.baseKey || !RESUMABLE_PHASES.includes(saved.phase)) {
      return;
    }
    this.resumeSession(saved);
    this.notify(TEXT.TOAST_RESUMED);
  }

  // After closing the tab: the player joins the same room code again and gets their seat back.
  async rejoinSeat(key) {
    const seat = SessionStore.findClosedSeat(key);
    if (!seat) {
      return false;
    }
    // In the lobby the opponent may not be there yet; otherwise the round must still exist.
    if (seat.phase !== PHASES.LOBBY) {
      const reply = await this.api.getBoard(RoomKey.forRound(key, seat.round));
      if (!GameRules.parseBoard(reply)) {
        SessionStore.clearSeat(key, seat.myMark);
        return false;
      }
    }
    this.resumeSession(seat);
    this.notify(TEXT.TOAST_REJOINED);
    return true;
  }

  // Puts back a saved game. The board, round and score come from the save; the next poll
  // brings any moves made in the meantime (and counts a round that ended meanwhile).
  resumeSession(saved) {
    this.stopPolling();
    this.state = this.createInitialState();
    const cells = Array.isArray(saved.cells) && saved.cells.length === this.state.cells.length
      ? saved.cells
      : this.state.cells;
    this.setState({
      role: saved.role,
      baseKey: saved.baseKey,
      round: saved.round,
      roundKey: RoomKey.forRound(saved.baseKey, saved.round),
      myMark: saved.myMark,
      score: saved.score || this.state.score,
      cells,
      outcome: GameRules.getOutcome(cells),
      phase: saved.phase,
      resultVisible: saved.phase === PHASES.ROUND_OVER,
    });
    if (saved.phase === PHASES.LOBBY && saved.role === ROLES.PLAYER && saved.myMark === MARKS.O) {
      this.showLobbyReady();
    }
    this.startPolling();
  }

  // The tab is closing or reloading: keep the seat, marked as closed, so Join can give it back.
  handlePageHide() {
    const { role, phase } = this.state;
    if (role === ROLES.PLAYER && RESUMABLE_PHASES.includes(phase)) {
      SessionStore.markSeatClosed(this.state);
    }
  }

  // Leave button: this is on purpose, so the room is deleted and the game ends for both.
  leaveGame() {
    this.stopPolling();
    this.releaseServerGames();
    this.forgetSeat();
    this.state = this.createInitialState();
    this.setState({});
  }

  forgetSeat() {
    const { role, baseKey, myMark } = this.state;
    if (role === ROLES.PLAYER && baseKey) {
      SessionStore.clearSeat(baseKey, myMark);
    }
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
    this.api.resetGameOnExit(RoomKey.forHeartbeat(baseKey, MARKS.X));
    this.api.resetGameOnExit(RoomKey.forHeartbeat(baseKey, MARKS.O));
  }

  endSession() {
    this.stopPolling();
    this.releaseServerGames();
    this.forgetSeat();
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
    this.hostBeat = null;
    this.hostSeenAt = Date.now();
    this.schedulePoll(this.pollRun);
  }

  stopPolling() {
    this.pollRun += 1;
    this.heartbeatOn = false;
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
      if (run === this.pollRun) {
        await this.runHeartbeat();
      }
      this.markPollSuccess();
    } catch (error) {
      // While we cannot reach the server we cannot tell if the opponent is there either.
      this.opponentSeenAt = Date.now();
      this.markPollFailure();
    }
    if (run === this.pollRun) {
      this.schedulePoll(run);
    }
  }

  // =================================================================
  // Heartbeat: notice when the opponent disconnects, and give them time to come back
  // =================================================================

  // Runs after every player poll while both players are in the room.
  // The room creator also sends it while waiting in the lobby, so a spectator can tell
  // the room is really there.
  async runHeartbeat() {
    const { role, phase, myMark } = this.state;
    const hostInLobby = phase === PHASES.LOBBY && myMark === MARKS.X;
    if (role !== ROLES.PLAYER || (!hostInLobby && !HEARTBEAT_PHASES.includes(phase))) {
      this.heartbeatOn = false;
      return;
    }
    if (!this.heartbeatOn) {
      // Just started (game began, or this tab came back): start counting from now.
      this.heartbeatOn = true;
      this.beat = 0;
      this.opponentBeat = null;
      this.opponentSeenAt = Date.now();
    }
    await this.sendHeartbeat();
    if (hostInLobby) {
      // No opponent yet, so nothing to check; the away timer starts when the game begins.
      this.opponentSeenAt = Date.now();
      return;
    }
    await this.checkOpponentHeartbeat();
  }

  // "I am still here": put one more mark on my heartbeat board (ROOM-HBX or ROOM-HBO).
  // The server only knows games and boards, so a board that keeps changing is the signal.
  async sendHeartbeat() {
    const key = RoomKey.forHeartbeat(this.state.baseKey, this.state.myMark);
    const step = this.beat % HEARTBEAT_MOVES.length;
    if (step === 0) {
      await this.api.resetGame(key);
      await this.api.createGame(key);
      await this.api.createGame(key);
    }
    const [index, tile] = HEARTBEAT_MOVES[step];
    const { x, y } = GameRules.toCoordinates(index);
    const reply = await this.api.move(key, tile, x, y);
    this.beat = GameRules.parseBoard(reply) ? this.beat + 1 : 0;
  }

  // Reads the opponent's heartbeat board. If it has not changed for AWAY_AFTER_MS,
  // the opponent is away and the countdown (RETURN_LIMIT_MS) starts.
  async checkOpponentHeartbeat() {
    const { baseKey, myMark, opponentAway } = this.state;
    const otherMark = myMark === MARKS.X ? MARKS.O : MARKS.X;
    const reply = await this.api.getBoard(RoomKey.forHeartbeat(baseKey, otherMark));
    const now = Date.now();
    if (reply !== SERVER_REPLY.NOT_STARTED && reply !== this.opponentBeat) {
      this.opponentBeat = reply;
      this.opponentSeenAt = now;
      if (opponentAway) {
        this.setState({ opponentAway: false, awayExpired: false, awaySecondsLeft: 0 });
        this.notify(TEXT.TOAST_OPPONENT_BACK);
      }
      return;
    }
    if (now - this.opponentSeenAt < AWAY_AFTER_MS) {
      return;
    }
    if (!opponentAway) {
      this.awayDeadline = now + RETURN_LIMIT_MS;
    }
    const msLeft = Math.max(0, this.awayDeadline - now);
    this.setState({
      opponentAway: true,
      awaySecondsLeft: Math.ceil(msLeft / 1000),
      awayExpired: msLeft === 0,
    });
  }

  // "Keep waiting" after the countdown ran out: give the opponent the same time again.
  keepWaiting() {
    this.awayDeadline = Date.now() + RETURN_LIMIT_MS;
    this.setState({ awayExpired: false, awaySecondsLeft: Math.ceil(RETURN_LIMIT_MS / 1000) });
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
    if (!this.isStillOn(roundKey, PHASES.LOBBY)) {
      return;
    }
    if (cells) {
      this.setState({ phase: PHASES.PLAYING });
      this.applyBoard(cells);
      return;
    }
    await this.checkHostStillThere(roundKey);
  }

  // While the spectator waits, the room creator's heartbeat must keep changing.
  // If it stops (creator left or closed the tab), the room is gone: stop waiting.
  async checkHostStillThere(roundKey) {
    const reply = await this.api.getBoard(RoomKey.forHeartbeat(this.state.baseKey, MARKS.X));
    if (!this.isStillOn(roundKey, PHASES.LOBBY)) {
      return;
    }
    const now = Date.now();
    if (reply !== SERVER_REPLY.NOT_STARTED && reply !== this.hostBeat) {
      this.hostBeat = reply;
      this.hostSeenAt = now;
      return;
    }
    if (now - this.hostSeenAt >= AWAY_AFTER_MS) {
      this.endSession();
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