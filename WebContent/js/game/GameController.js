import {
  LOBBY_READY_MS,
  MARKS,
  MAX_MISSED_POLLS,
  MOVE_ERROR,
  OUTCOME,
  PHASES,
  RESULT_DELAY_MS,
  RESUMABLE_PHASES,
  ROLES,
} from "../config/game.js?v=20261215d";
import { SERVER_REPLY } from "../config/server.js?v=20261215d";
import { ERRORS, TEXT } from "../config/text.js?v=20261215d";
import { GameRules } from "./GameRules.js?v=20261215d";
import { PlayerProfile } from "./PlayerProfile.js?v=20261215d";
import { PlayerSync } from "./PlayerSync.js?v=20261215d";
import { Poller } from "./Poller.js?v=20261215d";
import { RoomKey } from "./RoomKey.js?v=20261215d";
import { SessionResume } from "./SessionResume.js?v=20261215d";
import { SessionStore } from "./SessionStore.js?v=20261215d";
import { SpectatorSync } from "./SpectatorSync.js?v=20261215d";

const MOVE_MESSAGES = Object.freeze({
  [MOVE_ERROR.OVER]: TEXT.TOAST_OVER,
  [MOVE_ERROR.TURN]: TEXT.TOAST_NOT_YOUR_TURN,
  [MOVE_ERROR.TAKEN]: TEXT.TOAST_TAKEN,
});

export class GameController extends EventTarget {
  constructor(api, recorder) {
    super();
    this.api = api;
    this.recorder = recorder;
    this.state = GameController.createInitialState();
    this.saveFailing = false;
    this.playerSync = new PlayerSync(this);
    this.spectatorSync = new SpectatorSync(this);
    this.resumer = new SessionResume(this);
    this.poller = new Poller({
      tick: () => this.pollOnce(),
      onConnectionLost: () => this.notify(TEXT.TOAST_CONNECTION_LOST, "error"),
      onConnectionBack: () => this.notify(TEXT.TOAST_CONNECTION_BACK),
    });
  }

  static createInitialState() {
    const cells = GameRules.createEmptyBoard();
    return {
      role: ROLES.PLAYER,
      phase: PHASES.HOME,
      baseKey: "",
      round: 1,
      roundKey: "",
      myMark: null,
      playerName: "",
      playerId: "",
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
    this.saveSession();
    this.emit("change", this.state);
  }

  resetState() {
    this.state = GameController.createInitialState();
  }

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

  isStillOn(roundKey, phase) {
    return this.state.roundKey === roundKey && this.state.phase === phase;
  }

  resumeSaved() {
    this.resumer.resumeSaved();
  }

  async createRoom(key) {
    if (await this.resumer.rejoinSeat(key)) {
      return;
    }
    if (await this.recorder.wasUsed(key)) {
      throw new Error(ERRORS.KEY_USED_BEFORE);
    }
    const reply = await this.api.createGame(key);
    if (reply === SERVER_REPLY.ALREADY_STARTED) {
      throw new Error(ERRORS.KEY_IN_USE);
    }
    GameController.assertMark(reply);
    this.startSession(ROLES.PLAYER, key, reply, PlayerProfile.forMark(reply));
    if (reply === MARKS.O) {
      this.notify(TEXT.TOAST_JOINED_EXISTING);
    }
  }

  async joinRoom(key) {
    if (await this.resumer.rejoinSeat(key)) {
      return;
    }
    const reply = await this.api.createGame(key);
    if (reply === SERVER_REPLY.ALREADY_STARTED) {
      throw new Error(ERRORS.ROOM_FULL);
    }
    GameController.assertMark(reply);
    if (reply === MARKS.X) {
      await this.api.resetGame(key);
      throw new Error(ERRORS.NO_ROOM);
    }
    this.startSession(ROLES.PLAYER, key, MARKS.O, PlayerProfile.forMark(MARKS.O));
  }

  async watchRoom(key) {
    const live = await this.spectatorSync.findLiveRound(key);
    if (!live) {
      throw new Error(ERRORS.NO_LIVE_GAME);
    }
    this.startSession(ROLES.SPECTATOR, key, null, { name: "", id: "" });
    this.enterRound(live.round);
    this.applyBoard(live.cells);
  }

  static assertMark(reply) {
    if (reply !== MARKS.X && reply !== MARKS.O) {
      throw new Error(ERRORS.UNEXPECTED);
    }
  }

  startSession(role, key, myMark, player) {
    this.resetState();
    this.setState({
      role,
      baseKey: key,
      roundKey: key,
      myMark,
      playerName: player.name,
      playerId: player.id,
      phase: PHASES.LOBBY,
    });
    if (role === ROLES.PLAYER && myMark === MARKS.O) {
      this.showLobbyReady();
    }
    this.startPolling();
  }

  showLobbyReady() {
    const { roundKey } = this.state;
    this.setState({ lobbyReady: true });
    setTimeout(() => {
      if (this.isStillOn(roundKey, PHASES.LOBBY)) {
        this.setState({ phase: PHASES.PLAYING });
      }
    }, LOBBY_READY_MS);
  }

  leaveGame() {
    this.stopPolling();
    this.releaseServerGames();
    this.forgetSeat();
    this.resetState();
    this.setState({});
  }

  endSession() {
    this.stopPolling();
    this.releaseServerGames();
    this.forgetSeat();
    this.setState({ phase: PHASES.ENDED, resultVisible: false });
  }

  forgetSeat() {
    const { role, baseKey, myMark } = this.state;
    if (role === ROLES.PLAYER && baseKey) {
      SessionStore.clearSeat(baseKey, myMark);
    }
  }

  releaseServerGames() {
    const { role, phase, baseKey, round } = this.state;
    if (role !== ROLES.PLAYER || phase === PHASES.HOME) {
      return;
    }
    this.api.resetGameOnExit(RoomKey.forRound(baseKey, round));
    this.api.resetGameOnExit(RoomKey.forRound(baseKey, round + 1));
  }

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
    if (reply === SERVER_REPLY.TAKEN) {
      if (this.isStillOn(roundKey, PHASES.PLAYING)) {
        this.emit("reject", { index, message: TEXT.TOAST_TAKEN });
      }
      return;
    }
    const cells = GameRules.parseBoard(reply);
    if (!cells) {
      return;
    }

    this.recordMove(roundKey, index);
    if (this.isStillOn(roundKey, PHASES.PLAYING)) {
      this.applyBoard(cells);
    }
  }

  recordMove(roundKey, location) {
    const { playerId, playerName, myMark } = this.state;
    this.recorder
      .record({ roundKey, playerId, playerName, symbol: myMark, location })
      .then((result) => this.handleSaveResult(result));
  }

  handleSaveResult(result) {
    if (result.ok) {
      this.saveFailing = false;
      return;
    }
    if (!this.saveFailing) {
      this.saveFailing = true;
      this.notify(result.msg, "error");
    }
  }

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

  finishRound(outcome) {
    const score = { ...this.state.score };
    if (outcome.status === OUTCOME.DRAW) {
      score.draws += 1;
    } else {
      score[outcome.mark] += 1;
    }
    this.setState({ phase: PHASES.ROUND_OVER, score, resultVisible: false });
    const { roundKey } = this.state;
    setTimeout(() => {
      if (this.isStillOn(roundKey, PHASES.ROUND_OVER)) {
        this.setState({ resultVisible: true });
      }
    }, RESULT_DELAY_MS);
  }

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

  startPolling() {
    this.poller.start();
  }

  stopPolling() {
    this.poller.stop();
  }

  pollOnce() {
    const { role, phase } = this.state;
    const sync = role === ROLES.SPECTATOR ? this.spectatorSync : this.playerSync;
    return sync.poll(phase);
  }

  countMissedPoll() {
    const missedPolls = this.state.missedPolls + 1;
    if (missedPolls >= MAX_MISSED_POLLS) {
      this.endSession();
      return;
    }
    this.setState({ missedPolls });
  }
}
