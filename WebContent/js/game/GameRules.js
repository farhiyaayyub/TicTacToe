/* =====================================================================
 GameRules.js - the Tic-Tac-Toe rules and the room codes (no DOM, no server)

 GameRules: reads the server's board text, finds whose turn it is (X first),
   checks win and draw, and says why a move is not allowed.
 RoomKey: cleans and validates a room code, makes a random one from a UUID,
   and builds the key of each round (ROOM, ROOM-R2, ROOM-R3 ...).
 ===================================================================== */

import {
  BOARD_SEPARATOR,
  BOARD_SIZE,
  CELL_COUNT,
  EMPTY,
  ERRORS,
  MARKS,
  MOVE_ERROR,
  OUTCOME,
  ROOM_KEY_MAX,
  ROOM_KEY_MIN,
  ROOM_KEY_PATTERN,
  ROUND_SEPARATOR,
  UUID_KEY_LENGTH,
  WIN_LINES,
} from "../utils/config.js";

export class GameRules {
  static createEmptyBoard() {
    return new Array(CELL_COUNT).fill(EMPTY);
  }

  // "X::O::::::" (server text) -> ['X', '', 'O', '', ...]. Returns null if it is not a board.
  static parseBoard(boardText) {
    const parts = String(boardText).split(BOARD_SEPARATOR);
    if (parts.length < CELL_COUNT) {
      return null;
    }
    const cells = parts.slice(0, CELL_COUNT);
    const isValid = cells.every((cell) => cell === EMPTY || cell === MARKS.X || cell === MARKS.O);
    return isValid ? cells : null;
  }

  static isSameBoard(first, second) {
    return first.every((cell, index) => cell === second[index]);
  }

  static countMarks(cells, mark) {
    return cells.filter((cell) => cell === mark).length;
  }

  // X always moves first, so equal counts mean it is X's turn.
  static getNextMark(cells) {
    const xCount = GameRules.countMarks(cells, MARKS.X);
    const oCount = GameRules.countMarks(cells, MARKS.O);
    return xCount === oCount ? MARKS.X : MARKS.O;
  }

  // Returns { mark, line } for three in a row, or null.
  static checkWin(cells) {
    const line = WIN_LINES.find(
      ([a, b, c]) => cells[a] !== EMPTY && cells[a] === cells[b] && cells[a] === cells[c],
    );
    return line ? { mark: cells[line[0]], line } : null;
  }

  static checkDraw(cells) {
    return cells.every((cell) => cell !== EMPTY) && !GameRules.checkWin(cells);
  }

  // The win is checked first, so a win on the last empty square is still a win.
  static getOutcome(cells) {
    const winner = GameRules.checkWin(cells);
    if (winner) {
      return { status: OUTCOME.WIN, mark: winner.mark, line: winner.line };
    }
    if (GameRules.checkDraw(cells)) {
      return { status: OUTCOME.DRAW, mark: null, line: [] };
    }
    return { status: OUTCOME.PLAYING, mark: null, line: [] };
  }

  // Returns why a move is not allowed (a MOVE_ERROR value), or null if it is allowed.
  static getMoveError(cells, index, myMark) {
    if (GameRules.getOutcome(cells).status !== OUTCOME.PLAYING) {
      return MOVE_ERROR.OVER;
    }
    if (GameRules.getNextMark(cells) !== myMark) {
      return MOVE_ERROR.TURN;
    }
    if (cells[index] !== EMPTY) {
      return MOVE_ERROR.TAKEN;
    }
    return null;
  }

  // The move servlet wants x (column) and y (row).
  static toCoordinates(index) {
    return { x: index % BOARD_SIZE, y: Math.floor(index / BOARD_SIZE) };
  }
}

// Room codes: validate, make one from a UUID, and the key of each round.
export class RoomKey {
  // "  ab12 " and "AB12" open the same room.
  static normalize(rawKey) {
    return String(rawKey).trim().toUpperCase();
  }

  // Returns an error message, or null when the key is valid.
  static validate(key) {
    if (key.length === 0) {
      return ERRORS.KEY_REQUIRED;
    }
    if (key.length < ROOM_KEY_MIN) {
      return ERRORS.KEY_TOO_SHORT;
    }
    if (key.length > ROOM_KEY_MAX) {
      return ERRORS.KEY_TOO_LONG;
    }
    if (!ROOM_KEY_PATTERN.test(key)) {
      return ERRORS.KEY_INVALID;
    }
    return null;
  }

  // A random UUID v4. crypto.randomUUID() only exists on https/localhost, so a phone
  // opening the game through the PC's IP address uses the getRandomValues() fallback.
  static createUuid() {
    if (globalThis.crypto.randomUUID) {
      return globalThis.crypto.randomUUID();
    }
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20),
    ].join("-");
  }

  // Room code = first 8 characters of a UUID, e.g. "3F9A1C7B": unique and easy to share.
  static generate() {
    return RoomKey.createUuid().replaceAll("-", "").slice(0, UUID_KEY_LENGTH).toUpperCase();
  }

  // The server cannot clear a board, so every round is a new server game:
  // round 1 = "ROOM", round 2 = "ROOM-R2", round 3 = "ROOM-R3" ...
  static forRound(baseKey, round) {
    return round === 1 ? baseKey : `${baseKey}${ROUND_SEPARATOR}${round}`;
  }
}
