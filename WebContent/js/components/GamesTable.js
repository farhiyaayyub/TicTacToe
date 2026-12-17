import { TEXT } from "../config/text.js";
import { UIComponent, createButton } from "./UIComponent.js";

const NO_VALUE = "—";

export class GamesTable extends UIComponent {
  initializeElements() {
    this.selectedId = "";
    this.columns = this.props.showRoom
      ? [TEXT.COL_ROOM, TEXT.COL_ROUND, TEXT.COL_GAME, ""]
      : [TEXT.COL_ROUND, TEXT.COL_GAME, ""];
    this.container = document.createElement("div");
    this.table = document.createElement("table");
    this.head = document.createElement("thead");
    this.headRow = document.createElement("tr");
    this.headCells = this.columns.map(() => document.createElement("th"));
    this.body = document.createElement("tbody");
    this.pager = document.createElement("div");
    this.prevButton = createButton(TEXT.PREV, ["btn-secondary", "btn-small"]);
    this.pageText = document.createElement("span");
    this.nextButton = createButton(TEXT.NEXT, ["btn-secondary", "btn-small"]);
  }

  setAttributes() {
    this.container.classList.add("history-block");
    this.container.hidden = true;
    this.table.classList.add("history-table");
    this.columns.forEach((label, index) => {
      this.headCells[index].textContent = label;
      this.headCells[index].scope = "col";
    });
    this.pager.classList.add("history-pager");
    this.pageText.classList.add("history-page-text");
  }

  appendElements() {
    this.container.append(this.table);
    this.table.append(this.head);
    this.head.append(this.headRow);
    this.headCells.forEach((cell) => this.headRow.append(cell));
    this.table.append(this.body);

    this.container.append(this.pager);
    this.pager.append(this.prevButton);
    this.pager.append(this.pageText);
    this.pager.append(this.nextButton);
  }

  bindEvents() {
    this.prevButton.addEventListener("click", () => this.props.onPage(this.page - 1));
    this.nextButton.addEventListener("click", () => this.props.onPage(this.page + 1));
  }

  update({ list, page, size, total }) {
    this.page = page;
    const pages = Math.max(1, Math.ceil(total / size));
    this.body.replaceChildren(...list.map((game) => this.createRow(game)));
    this.pageText.textContent = TEXT.PAGE_OF(page, pages);
    this.prevButton.disabled = page <= 1;
    this.nextButton.disabled = page >= pages;
    this.container.hidden = list.length === 0;
  }

  createRow(game) {
    const row = document.createElement("tr");
    const cells = [];
    if (this.props.showRoom) {
      cells.push(GamesTable.createCell(game.room || NO_VALUE));
    }
    cells.push(GamesTable.createCell(game.round ? String(game.round) : NO_VALUE));
    const idCell = GamesTable.createCell(game.gameid);
    idCell.classList.add("history-id");
    idCell.title = game.gameid;
    cells.push(idCell);
    const actionCell = document.createElement("td");
    const viewButton = createButton(TEXT.VIEW, ["btn-secondary", "btn-small"]);
    viewButton.addEventListener("click", () => this.props.onSelect(game.gameid));
    actionCell.append(viewButton);
    cells.push(actionCell);

    row.dataset.gameId = game.gameid;
    row.classList.toggle("is-selected", game.gameid === this.selectedId);
    row.append(...cells);
    return row;
  }

  select(gameId) {
    this.selectedId = gameId;
    Array.from(this.body.rows).forEach((row) => {
      row.classList.toggle("is-selected", row.dataset.gameId === gameId);
    });
  }

  static createCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
  }
}
