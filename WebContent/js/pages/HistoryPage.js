import { ROOM_KEY_LENGTH } from "../config/game.js";
import { HISTORY_PAGE_SIZE } from "../config/server.js";
import { TEXT } from "../config/text.js";
import { GamesTable } from "../components/GamesTable.js";
import { MovesTable } from "../components/MovesTable.js";
import { ReplayBoard } from "../components/ReplayBoard.js";
import { UIComponent, createButton } from "../components/UIComponent.js";
import { PlayerProfile } from "../game/PlayerProfile.js";
import { RoomHistory } from "../game/RoomHistory.js";
import { RoomKey } from "../game/RoomKey.js";

export class HistoryPage extends UIComponent {
  initializeElements() {
    this.roomGames = [];
    this.roomHistory = new RoomHistory(this.props.api);
    this.recentRequest = 0;
    this.gamesRequest = 0;
    this.movesRequest = 0;
    this.container = document.createElement("section");
    this.card = document.createElement("div");
    this.header = document.createElement("div");
    this.titleGroup = document.createElement("div");
    this.title = document.createElement("h2");
    this.subtitle = document.createElement("p");
    this.backButton = createButton(TEXT.BACK, ["btn-secondary", "btn-small", "history-back"]);

    this.roomForm = document.createElement("form");
    this.roomLabel = document.createElement("label");
    this.roomRow = document.createElement("div");
    this.roomInput = document.createElement("input");
    this.searchButton = document.createElement("button");
    this.roomError = document.createElement("p");

    this.recentBlock = document.createElement("div");
    this.recentTitle = document.createElement("h3");
    this.recentList = document.createElement("div");
    this.recentStatus = document.createElement("p");

    this.statusText = document.createElement("p");
    this.gamesTable = new GamesTable({
      onPage: (page) => this.showRoomPage(page),
      onSelect: (gameId) => this.loadMoves(gameId),
    });
    this.movesBlock = document.createElement("div");
    this.movesTitle = document.createElement("h3");
    this.movesStatus = document.createElement("p");
    this.replay = new ReplayBoard({ onStep: (step) => this.movesTable.markStep(step) });
    this.movesTable = new MovesTable();
  }

  setAttributes() {
    this.container.id = "history-screen";
    this.container.classList.add("screen", "history-screen");
    this.card.classList.add("history-card");
    this.header.classList.add("history-header");
    this.title.classList.add("history-title");
    this.title.textContent = TEXT.HISTORY_TITLE;
    this.subtitle.classList.add("history-intro");
    this.subtitle.textContent = TEXT.HISTORY_SUBTITLE;

    this.roomForm.classList.add("history-room-form");
    this.roomForm.noValidate = true;
    this.roomLabel.classList.add("form-label");
    this.roomLabel.htmlFor = "history-room";
    this.roomLabel.textContent = TEXT.HISTORY_ROOM_LABEL;
    this.roomRow.classList.add("input-row");
    this.roomInput.id = "history-room";
    this.roomInput.classList.add("key-input");
    this.roomInput.type = "text";
    this.roomInput.maxLength = ROOM_KEY_LENGTH;
    this.roomInput.size = 1;
    this.roomInput.autocomplete = "off";
    this.roomInput.spellcheck = false;
    this.roomInput.placeholder = TEXT.HISTORY_ROOM_PLACEHOLDER;
    this.roomInput.setAttribute("autocapitalize", "characters");
    this.roomInput.setAttribute("aria-describedby", "history-room-error");
    this.searchButton.type = "submit";
    this.searchButton.classList.add("btn", "btn-primary");
    this.searchButton.textContent = TEXT.HISTORY_SEARCH;
    this.roomError.id = "history-room-error";
    this.roomError.classList.add("form-error");
    this.roomError.setAttribute("role", "alert");

    this.recentBlock.classList.add("history-recent");
    this.recentTitle.classList.add("history-subtitle");
    this.recentTitle.textContent = TEXT.HISTORY_RECENT;
    this.recentList.classList.add("history-recent-list");
    this.recentStatus.classList.add("history-status");
    this.recentStatus.setAttribute("role", "status");

    this.statusText.classList.add("history-status");
    this.statusText.setAttribute("role", "status");
    this.movesBlock.classList.add("history-block", "history-moves");
    this.movesBlock.hidden = true;
    this.movesTitle.classList.add("history-subtitle");
    this.movesStatus.classList.add("history-status");
    this.movesStatus.setAttribute("role", "status");
  }

  appendElements() {
    this.container.append(this.card);
    this.card.append(this.header);
    this.header.append(this.titleGroup);
    this.titleGroup.append(this.title);
    this.titleGroup.append(this.subtitle);
    this.header.append(this.backButton);

    this.card.append(this.roomForm);
    this.roomForm.append(this.roomLabel);
    this.roomForm.append(this.roomRow);
    this.roomRow.append(this.roomInput);
    this.roomRow.append(this.searchButton);
    this.roomForm.append(this.roomError);

    this.card.append(this.recentBlock);
    this.recentBlock.append(this.recentTitle);
    this.recentBlock.append(this.recentList);
    this.recentBlock.append(this.recentStatus);

    this.card.append(this.statusText);
    this.gamesTable.render(this.card);

    this.card.append(this.movesBlock);
    this.movesBlock.append(this.movesTitle);
    this.movesBlock.append(this.movesStatus);
    this.replay.render(this.movesBlock);
    this.movesTable.render(this.movesBlock);
  }

  bindEvents() {
    this.backButton.addEventListener("click", () => this.goBack());
    this.roomInput.addEventListener("input", () => {
      this.roomInput.value = this.roomInput.value.toUpperCase();
      this.showRoomError("");
    });
    this.roomForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.searchRoom();
    });
  }

  goBack() {
    this.replay.stop();
    this.props.onBack();
  }

  open() {
    this.clearResults();
    this.roomInput.value = "";
    this.showRoomError("");
    this.statusText.hidden = true;
    this.loadRecentRooms();
  }

  async loadRecentRooms() {
    const request = ++this.recentRequest;
    this.recentBlock.hidden = true;
    this.recentList.replaceChildren();
    const result = await this.roomHistory.findRecentRooms(PlayerProfile.allIds());
    if (request !== this.recentRequest) {
      return;
    }
    if (!result.ok) {
      this.recentStatus.textContent = result.msg;
      this.recentStatus.hidden = false;
      this.recentBlock.hidden = false;
      return;
    }
    this.recentList.replaceChildren(...result.rooms.map((room) => this.createRoomButton(room)));
    this.recentStatus.hidden = true;
    this.recentBlock.hidden = result.rooms.length === 0;
  }

  createRoomButton(room) {
    const button = createButton(TEXT.HISTORY_RECENT_ROOM(room.key, room.rounds), ["btn-secondary", "btn-small"]);
    button.dataset.room = room.key;
    button.addEventListener("click", () => {
      this.roomInput.value = room.key;
      this.searchRoom();
    });
    return button;
  }

  markRoom(key) {
    Array.from(this.recentList.children).forEach((button) => {
      button.classList.toggle("is-selected", button.dataset.room === key);
    });
  }

  clearResults() {
    this.gamesRequest += 1;
    this.movesRequest += 1;
    this.roomGames = [];
    this.replay.stop();
    this.gamesTable.select("");
    this.gamesTable.update({ list: [], page: 1, size: HISTORY_PAGE_SIZE, total: 0 });
    this.movesBlock.hidden = true;
  }

  async searchRoom() {
    const key = RoomKey.normalize(this.roomInput.value);
    const error = RoomKey.validate(key);
    this.showRoomError(error || "");
    if (error) {
      return;
    }
    this.clearResults();
    this.markRoom(key);
    const request = ++this.gamesRequest;
    this.statusText.hidden = false;
    this.statusText.textContent = TEXT.HISTORY_LOADING;
    this.searchButton.disabled = true;
    const result = await this.roomHistory.findGames(key);
    this.searchButton.disabled = false;
    if (request !== this.gamesRequest) {
      return;
    }
    if (!result.ok) {
      this.statusText.textContent = result.msg;
      return;
    }
    if (result.games.length === 0) {
      this.statusText.textContent = TEXT.HISTORY_ROOM_EMPTY(key);
      return;
    }
    this.roomGames = result.games;
    this.showRoomPage(1);
    this.statusText.hidden = true;
  }

  showRoomPage(page) {
    const start = (page - 1) * HISTORY_PAGE_SIZE;
    this.gamesTable.update({
      list: this.roomGames.slice(start, start + HISTORY_PAGE_SIZE),
      page,
      size: HISTORY_PAGE_SIZE,
      total: this.roomGames.length,
    });
  }

  showRoomError(message) {
    this.roomError.textContent = message;
    this.roomInput.classList.toggle("has-error", message !== "");
    this.roomInput.setAttribute("aria-invalid", String(message !== ""));
  }

  async loadMoves(gameId) {
    const request = ++this.movesRequest;
    this.replay.stop();
    this.gamesTable.select(gameId);
    this.movesBlock.hidden = false;
    const game = this.roomGames.find((item) => item.gameid === gameId);
    this.movesTitle.textContent = game ? TEXT.HISTORY_ROUND_MOVES(game.round) : TEXT.HISTORY_MOVES;
    this.movesStatus.textContent = TEXT.HISTORY_LOADING;
    this.movesTable.update([]);
    const result = await this.props.api.getGameMoves(gameId);
    if (request !== this.movesRequest) {
      return;
    }
    if (!result.ok || !result.data || !Array.isArray(result.data.list)) {
      this.movesStatus.textContent = result.msg;
      this.replay.load([]);
      this.replay.stop();
      return;
    }
    const moves = HistoryPage.sortByDate(result.data.list);
    this.movesStatus.textContent = "";
    this.movesTable.update(moves);
    this.replay.load(moves);
  }

  static sortByDate(moves) {
    return [...moves].sort((a, b) => String(a.datesave).localeCompare(String(b.datesave)));
  }
}
