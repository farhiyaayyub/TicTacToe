import { CELL_COUNT, EMPTY, MARKS } from "../config/game.js?v=20261215e";
import { GameRules } from "../game/GameRules.js?v=20261215e";
import { UIComponent } from "./UIComponent.js?v=20261215e";

const SVG_NS = "http://www.w3.org/2000/svg";

export class Board extends UIComponent {
  initializeElements() {
    this.shownCells = new Array(CELL_COUNT).fill(EMPTY);
    this.container = document.createElement("div");
    this.grid = document.createElement("div");
    this.cells = Array.from({ length: CELL_COUNT }, () => document.createElement("button"));
  }

  setAttributes() {
    this.container.classList.add("board-wrap");
    this.container.classList.toggle("is-small", Boolean(this.props.isReadOnly));
    this.grid.classList.add("board", "is-locked");
    this.grid.setAttribute("role", "group");
    this.grid.setAttribute("aria-label", "Tic Tac Toe board");
    this.cells.forEach((cell, index) => {
      cell.type = "button";
      cell.classList.add("cell", "is-empty");
      cell.dataset.index = String(index);
      cell.disabled = Boolean(this.props.isReadOnly);
      cell.setAttribute("aria-label", Board.getCellLabel(index, EMPTY));
    });
  }

  appendElements() {
    this.container.append(this.grid);
    this.cells.forEach((cell) => this.grid.append(cell));
  }

  bindEvents() {
    this.cells.forEach((cell, index) => {
      if (this.props.onCellClick) {
        cell.addEventListener("click", () => this.props.onCellClick(index));
      }
      cell.addEventListener("animationend", () => cell.classList.remove("is-shaking"));
    });
  }

  static getCellLabel(index, value) {
    const { x, y } = GameRules.toCoordinates(index);
    return `Row ${y + 1}, column ${x + 1}: ${value || "empty"}`;
  }

  update({ cells, winningLine = [], isMyTurn = false, previewMark = "" }) {
    this.grid.classList.toggle("is-my-turn", isMyTurn);
    this.grid.classList.toggle("is-locked", !isMyTurn);
    this.grid.dataset.preview = previewMark;
    cells.forEach((value, index) => this.updateCell(index, value, winningLine.includes(index)));
    this.shownCells = [...cells];
  }

  updateCell(index, value, isWinning) {
    const cell = this.cells[index];
    if (value !== this.shownCells[index]) {
      cell.replaceChildren();
      if (value !== EMPTY) {
        cell.append(Board.createMark(value));
      }
      cell.setAttribute("aria-label", Board.getCellLabel(index, value));
    }
    cell.classList.toggle("is-empty", value === EMPTY);
    cell.classList.toggle("is-x", value === MARKS.X);
    cell.classList.toggle("is-o", value === MARKS.O);
    cell.classList.toggle("is-winning", isWinning);
  }

  static createMark(mark) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("mark", `mark-${mark.toLowerCase()}`);
    if (mark === MARKS.X) {
      svg.append(Board.createSvgLine(20, 20, 80, 80), Board.createSvgLine(80, 20, 20, 80));
    } else {
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "50");
      circle.setAttribute("cy", "50");
      circle.setAttribute("r", "31");
      circle.setAttribute("pathLength", "100");
      svg.append(circle);
    }
    return svg;
  }

  static createSvgLine(x1, y1, x2, y2) {
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    line.setAttribute("pathLength", "100");
    return line;
  }

  shake(index) {
    const cell = this.cells[index];
    cell.classList.remove("is-shaking");
    void cell.offsetWidth;
    cell.classList.add("is-shaking");
  }
}
