const TAB_KEY = "ttt-session";
const SEAT_PREFIX = "ttt-seat:";
const SEAT_MAX_AGE_MS = 30 * 60 * 1000; // a seat is kept for 30 minutes (the opponent decides sooner)

// The parts of the game state that are saved.
function pickSaved(state) {
  const { role, baseKey, round, myMark, phase, cells, score } = state;
  return { role, baseKey, round, myMark, phase, cells, score };
}

// Storage can be turned off in the browser, so every call is allowed to fail.
function readJson(storage, key) {
  try {
    return JSON.parse(storage.getItem(key));
  } catch (error) {
    return null;
  }
}

function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Nothing to do: the game still works, it just cannot be resumed.
  }
}

function remove(storage, key) {
  try {
    storage.removeItem(key);
  } catch (error) {
    // Same as above.
  }
}

function seatKey(baseKey, mark) {
  return `${SEAT_PREFIX}${baseKey}:${mark}`;
}

export class SessionStore {
  // ---- This tab (refresh) -------------------------------------------

  static saveTab(state) {
    writeJson(sessionStorage, TAB_KEY, pickSaved(state));
  }

  static loadTab() {
    return readJson(sessionStorage, TAB_KEY);
  }

  static clearTab() {
    remove(sessionStorage, TAB_KEY);
  }

  // ---- Seats (closed tab, then Join again) --------------------------

  static saveSeat(state) {
    const seat = { ...pickSaved(state), savedAt: Date.now(), closedAt: null };
    writeJson(localStorage, seatKey(state.baseKey, state.myMark), seat);
  }

  // Called when the tab closes or reloads.
  static markSeatClosed(state) {
    const key = seatKey(state.baseKey, state.myMark);
    const seat = readJson(localStorage, key);
    if (seat) {
      writeJson(localStorage, key, { ...seat, closedAt: Date.now() });
    }
  }

  // The seat of a closed tab in this room. If both X and O were played in this
  // browser (two tabs), the one closed last is the one being reopened.
  static findClosedSeat(baseKey) {
    const now = Date.now();
    return ["X", "O"]
      .map((mark) => readJson(localStorage, seatKey(baseKey, mark)))
      .filter((seat) => seat && seat.closedAt && now - seat.savedAt < SEAT_MAX_AGE_MS)
      .sort((a, b) => b.closedAt - a.closedAt)[0] || null;
  }

  static clearSeat(baseKey, mark) {
    remove(localStorage, seatKey(baseKey, mark));
  }

  static clearRoom(baseKey) {
    SessionStore.clearSeat(baseKey, "X");
    SessionStore.clearSeat(baseKey, "O");
  }
}
