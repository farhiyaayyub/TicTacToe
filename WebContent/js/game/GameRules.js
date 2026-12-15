import {
  BOARD_SEPARATOR,
  BOARD_SIZE,
  CELL_COUNT,
  EMPTY,
  MARKS,
  MOVE_ERROR,
  OUTCOME,
  WIN_LINES,
} from "../config/game.js?v=20261215e";

export class GameRules {
  static createEmptyBoard() {
    return new Array(CELL_COUNT).fill(EMPTY);
  }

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

  static getNextMark(cells) {
    const xCount = GameRules.countMarks(cells, MARKS.X);
    const oCount = GameRules.countMarks(cells, MARKS.O);
    return xCount === oCount ? MARKS.X : MARKS.O;
  }

  static checkWin(cells) {
    const line = WIN_LINES.find(
      ([a, b, c]) => cells[a] !== EMPTY && cells[a] === cells[b] && cells[a] === cells[c],
    );
    return line ? { mark: cells[line[0]], line } : null;
  }

  static checkDraw(cells) {
    return cells.every((cell) => cell !== EMPTY) && !GameRules.checkWin(cells);
  }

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

  static toCoordinates(index) {
    return { x: index % BOARD_SIZE, y: Math.floor(index / BOARD_SIZE) };
  }
}
