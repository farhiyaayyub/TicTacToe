import { MARKS, PHASES, RESUMABLE_PHASES, ROLES } from "../config/game.js?v=20261215d";
import { TEXT } from "../config/text.js?v=20261215d";
import { GameRules } from "./GameRules.js?v=20261215d";
import { PlayerProfile } from "./PlayerProfile.js?v=20261215d";
import { RoomKey } from "./RoomKey.js?v=20261215d";
import { SessionStore } from "./SessionStore.js?v=20261215d";

export class SessionResume {
  constructor(game) {
    this.game = game;

    window.addEventListener("pagehide", () => this.handlePageHide());
  }

  resumeSaved() {
    const saved = SessionStore.loadTab();
    if (!saved || !saved.baseKey || !RESUMABLE_PHASES.includes(saved.phase)) {
      return;
    }
    this.resume(saved);
    this.game.notify(TEXT.TOAST_RESUMED);
  }

  async rejoinSeat(key) {
    const seat = SessionStore.findClosedSeat(key);
    if (!seat) {
      return false;
    }

    if (seat.phase !== PHASES.LOBBY) {
      const reply = await this.game.api.getBoard(RoomKey.forRound(key, seat.round));
      if (!GameRules.parseBoard(reply)) {
        SessionStore.clearSeat(key, seat.myMark);
        return false;
      }
    }
    this.resume(seat);
    this.game.notify(TEXT.TOAST_REJOINED);
    return true;
  }

  resume(saved) {
    const { game } = this;
    game.stopPolling();
    game.resetState();
    const emptyCells = game.getState().cells;
    const cells = Array.isArray(saved.cells) && saved.cells.length === emptyCells.length
      ? saved.cells
      : emptyCells;
    const player = SessionResume.getSavedPlayer(saved);
    game.setState({
      role: saved.role,
      baseKey: saved.baseKey,
      round: saved.round,
      roundKey: RoomKey.forRound(saved.baseKey, saved.round),
      myMark: saved.myMark,
      playerName: player.name,
      playerId: player.id,
      score: saved.score || game.getState().score,
      cells,
      outcome: GameRules.getOutcome(cells),
      phase: saved.phase,
      resultVisible: saved.phase === PHASES.ROUND_OVER,
    });
    if (saved.phase === PHASES.LOBBY && saved.role === ROLES.PLAYER && saved.myMark === MARKS.O) {
      game.showLobbyReady();
    }
    game.startPolling();
  }

  static getSavedPlayer(saved) {
    if (saved.playerId && saved.playerName) {
      return { name: saved.playerName, id: saved.playerId };
    }
    const canUseMark = saved.role === ROLES.PLAYER && (saved.myMark === MARKS.X || saved.myMark === MARKS.O);
    return canUseMark ? PlayerProfile.forMark(saved.myMark) : { name: "", id: "" };
  }

  handlePageHide() {
    const state = this.game.getState();
    if (state.role === ROLES.PLAYER && RESUMABLE_PHASES.includes(state.phase)) {
      SessionStore.markSeatClosed(state);
    }
  }
}
