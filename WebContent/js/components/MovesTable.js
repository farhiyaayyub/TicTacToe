import { MARKS } from "../config/game.js?v=20261215e";
import { TEXT } from "../config/text.js?v=20261215e";
import { UIComponent } from "./UIComponent.js?v=20261215e";

const COLUMNS = [TEXT.COL_NUMBER, TEXT.COL_PLAYER, TEXT.COL_SYMBOL, TEXT.COL_CELL, TEXT.COL_DATE];
const PLAYER_NAMES = Object.freeze({ [MARKS.X]: TEXT.PLAYER_ONE, [MARKS.O]: TEXT.PLAYER_TWO });

export class MovesTable extends UIComponent {
  initializeElements() {
    this.container = document.createElement("table");
    this.head = document.createElement("thead");
    this.headRow = document.createElement("tr");
    this.headCells = COLUMNS.map(() => document.createElement("th"));
    this.body = document.createElement("tbody");
  }

  setAttributes() {
    this.container.classList.add("history-table");
    COLUMNS.forEach((label, index) => {
      this.headCells[index].textContent = label;
      this.headCells[index].scope = "col";
    });
  }

  appendElements() {
    this.container.append(this.head);
    this.head.append(this.headRow);
    this.headCells.forEach((cell) => this.headRow.append(cell));
    this.container.append(this.body);
  }

  update(moves) {
    this.body.replaceChildren(...moves.map((move, index) => MovesTable.createRow(move, index + 1)));
  }

  static createRow(move, number) {
    const row = document.createElement("tr");
    const player = PLAYER_NAMES[move.symbol] || move.playerid;
    const values = [String(number), player, move.symbol, String(move.location), move.datesave];
    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    });
    row.classList.add(`is-${String(move.symbol).toLowerCase()}`);
    return row;
  }

  markStep(step) {
    Array.from(this.body.rows).forEach((row, index) => {
      row.classList.toggle("is-current", index === step - 1);
    });
  }
}
