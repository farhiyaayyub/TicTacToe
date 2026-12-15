import { MARKS } from "../config/game.js?v=20261215a";
import { readJson, removeKey, writeJson } from "../utils/storage.js?v=20261215a";

const TAB_KEY = "ttt-session";
const SEAT_PREFIX = "ttt-seat:";
const SEAT_MAX_AGE_MS = 30 * 60 * 1000;

function pickSaved(state) {
  const { role, baseKey, round, myMark, phase, cells, score, playerName, playerId } = state;
  return { role, baseKey, round, myMark, phase, cells, score, playerName, playerId };
}

function seatKey(baseKey, mark) {
  return `${SEAT_PREFIX}${baseKey}:${mark}`;
}

export class SessionStore {
  static saveTab(state) {
    writeJson(sessionStorage, TAB_KEY, pickSaved(state));
  }

  static loadTab() {
    return readJson(sessionStorage, TAB_KEY);
  }

  static clearTab() {
    removeKey(sessionStorage, TAB_KEY);
  }

  static saveSeat(state) {
    const seat = { ...pickSaved(state), savedAt: Date.now(), closedAt: null };
    writeJson(localStorage, seatKey(state.baseKey, state.myMark), seat);
  }

  static markSeatClosed(state) {
    const key = seatKey(state.baseKey, state.myMark);
    const seat = readJson(localStorage, key);
    if (seat) {
      writeJson(localStorage, key, { ...seat, closedAt: Date.now() });
    }
  }

  static findClosedSeat(baseKey) {
    const now = Date.now();
    return [MARKS.X, MARKS.O]
      .map((mark) => readJson(localStorage, seatKey(baseKey, mark)))
      .filter((seat) => seat && seat.closedAt && now - seat.savedAt < SEAT_MAX_AGE_MS)
      .sort((a, b) => b.closedAt - a.closedAt)[0] || null;
  }

  static clearSeat(baseKey, mark) {
    removeKey(localStorage, seatKey(baseKey, mark));
  }
}
