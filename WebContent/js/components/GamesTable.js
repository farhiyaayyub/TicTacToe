import { TEXT } from "../config/text.js";
import { UIComponent, createButton } from "./UIComponent.js";

export class GamesTable extends UIComponent {
  initializeElements() {
    this.selectedId = "";
    this.container = document.createElement("div");
    this.table = document.createElement("table");
    this.head = document.createElement("thead");
    this.headRow = document.createElement("tr");
    this.headCells = [TEXT.COL_NUMBER, TEXT.COL_GAME, ""].map(() => document.createElement("th"));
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
    [TEXT.COL_NUMBER, TEXT.COL_GAME, ""].forEach((label, index) => {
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

  update({ list, page, size, total, numberLabel = TEXT.COL_NUMBER }) {
    this.page = page;
    this.headCells[0].textContent = numberLabel;
    const pages = Math.max(1, Math.ceil(total / size));
    const firstNumber = (page - 1) * size + 1;
    this.body.replaceChildren(...list.map((game, index) => this.createRow(game, firstNumber + index)));
    this.pageText.textContent = TEXT.PAGE_OF(page, pages);
    this.prevButton.disabled = page <= 1;
    this.nextButton.disabled = page >= pages;
    this.container.hidden = list.length === 0;
  }

  createRow(game, number) {
    const row = document.createElement("tr");
    const numberCell = document.createElement("td");
    const idCell = document.createElement("td");
    const actionCell = document.createElement("td");
    const viewButton = createButton(TEXT.VIEW, ["btn-secondary", "btn-small"]);
    numberCell.textContent = String(game.round || number);
    idCell.textContent = game.gameid;
    idCell.classList.add("history-id");
    row.dataset.gameId = game.gameid;
    row.classList.toggle("is-selected", game.gameid === this.selectedId);
    viewButton.addEventListener("click", () => this.props.onSelect(game.gameid));
    row.append(numberCell, idCell, actionCell);
    actionCell.append(viewButton);
    return row;
  }

  select(gameId) {
    this.selectedId = gameId;
    Array.from(this.body.rows).forEach((row) => {
      row.classList.toggle("is-selected", row.dataset.gameId === gameId);
    });
  }
}
