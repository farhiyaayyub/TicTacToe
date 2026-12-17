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

const MODES = Object.freeze({ PLAYER: "player", ROOM: "room" });
const TAB_LABELS = Object.freeze({
  [MODES.PLAYER]: TEXT.HISTORY_BY_PLAYER,
  [MODES.ROOM]: TEXT.HISTORY_BY_ROOM,
});

export class HistoryPage extends UIComponent {
  initializeElements() {
    this.mode = MODES.PLAYER;
    this.roomGames = [];
    this.roomHistory = new RoomHistory(this.props.api);
    this.gamesRequest = 0;
    this.movesRequest = 0;
    this.container = document.createElement("section");
    this.card = document.createElement("div");
    this.header = document.createElement("div");
    this.titleGroup = document.createElement("div");
    this.title = document.createElement("h2");
    this.subtitle = document.createElement("p");
    this.backButton = createButton(TEXT.BACK, ["btn-secondary", "btn-small", "history-back"]);
    this.tabs = document.createElement("div");
    this.tabButtons = Object.values(MODES).map((mode) => createButton(TAB_LABELS[mode], []));

    this.playerView = document.createElement("div");
    this.playerPanel = document.createElement("div");
    this.playerLabel = document.createElement("label");
    this.playerSelect = document.createElement("select");
    this.playerIdText = document.createElement("p");
    this.emptyBox = document.createElement("div");
    this.emptyMarks = document.createElement("div");
    this.emptyX = document.createElement("span");
    this.emptyO = document.createElement("span");
    this.emptyTitle = document.createElement("h3");
    this.emptyText = document.createElement("p");
    this.playButton = createButton(TEXT.HISTORY_PLAY, ["btn-primary"]);

    this.roomForm = document.createElement("form");
    this.roomLabel = document.createElement("label");
    this.roomRow = document.createElement("div");
    this.roomInput = document.createElement("input");
    this.searchButton = document.createElement("button");
    this.roomError = document.createElement("p");

    this.statusText = document.createElement("p");
    this.gamesTitle = document.createElement("h3");
    this.gamesTable = new GamesTable({
      onPage: (page) => this.changePage(page),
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
    this.tabs.classList.add("tabs", "history-tabs");
    this.tabs.setAttribute("role", "tablist");
    this.tabButtons.forEach((button, index) => {
      button.className = "tab";
      button.setAttribute("role", "tab");
      button.dataset.mode = Object.values(MODES)[index];
    });

    this.playerView.classList.add("history-view");
    this.playerPanel.classList.add("history-player-panel");
    this.playerLabel.classList.add("form-label");
    this.playerLabel.htmlFor = "history-player";
    this.playerLabel.textContent = TEXT.HISTORY_PLAYER;
    this.playerSelect.id = "history-player";
    this.playerSelect.classList.add("history-select");
    this.playerIdText.classList.add("history-player-id");
    this.emptyBox.classList.add("history-empty");
    this.emptyBox.hidden = true;
    this.emptyMarks.classList.add("history-empty-marks");
    this.emptyMarks.setAttribute("aria-hidden", "true");
    this.emptyX.classList.add("history-empty-x");
    this.emptyX.textContent = "X";
    this.emptyO.classList.add("history-empty-o");
    this.emptyO.textContent = "O";
    this.emptyTitle.classList.add("history-empty-title");
    this.emptyTitle.textContent = TEXT.HISTORY_EMPTY_TITLE;
    this.emptyText.classList.add("history-empty-text");
    this.emptyText.textContent = TEXT.HISTORY_NO_PLAYERS;

    this.roomForm.classList.add("history-player-panel", "history-room-form");
    this.roomForm.noValidate = true;
    this.roomForm.hidden = true;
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

    this.statusText.classList.add("history-status");
    this.statusText.setAttribute("role", "status");
    this.gamesTitle.classList.add("history-subtitle");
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

    this.card.append(this.tabs);
    this.tabButtons.forEach((button) => this.tabs.append(button));

    this.card.append(this.playerView);
    this.playerView.append(this.playerPanel);
    this.playerPanel.append(this.playerLabel);
    this.playerPanel.append(this.playerSelect);
    this.playerPanel.append(this.playerIdText);
    this.playerView.append(this.emptyBox);
    this.emptyBox.append(this.emptyMarks);
    this.emptyMarks.append(this.emptyX);
    this.emptyMarks.append(this.emptyO);
    this.emptyBox.append(this.emptyTitle);
    this.emptyBox.append(this.emptyText);
    this.emptyBox.append(this.playButton);

    this.card.append(this.roomForm);
    this.roomForm.append(this.roomLabel);
    this.roomForm.append(this.roomRow);
    this.roomRow.append(this.roomInput);
    this.roomRow.append(this.searchButton);
    this.roomForm.append(this.roomError);

    this.card.append(this.gamesTitle);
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
    this.playButton.addEventListener("click", () => this.goBack());
    this.playerSelect.addEventListener("change", () => this.selectPlayer(this.playerSelect.value));
    this.tabButtons.forEach((button) => {
      button.addEventListener("click", () => this.showMode(button.dataset.mode));
    });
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
    this.showMode(MODES.PLAYER);
  }

  showMode(mode) {
    this.mode = mode;
    this.tabButtons.forEach((button) => {
      const isSelected = button.dataset.mode === mode;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-selected", String(isSelected));
    });
    this.playerView.hidden = mode !== MODES.PLAYER;
    this.roomForm.hidden = mode !== MODES.ROOM;
    this.clearResults();
    if (mode === MODES.ROOM) {
      this.openRoomSearch();
      return;
    }
    this.openPlayers();
  }

  openPlayers() {
    const players = PlayerProfile.list();
    const lastId = PlayerProfile.getLastId();
    this.playerSelect.replaceChildren(...players.map((player) => {
      const option = document.createElement("option");
      option.value = player.id;
      option.textContent = player.name;
      return option;
    }));
    const hasPlayers = players.length > 0;
    this.playerPanel.hidden = !hasPlayers;
    this.emptyBox.hidden = hasPlayers;
    this.showGamesHeading(hasPlayers, TEXT.HISTORY_GAMES);
    if (!hasPlayers) {
      return;
    }
    const selected = players.some((p) => p.id === lastId) ? lastId : players[0].id;
    this.playerSelect.value = selected;
    this.selectPlayer(selected);
  }

  openRoomSearch() {
    this.roomInput.value = "";
    this.showRoomError("");
    this.showGamesHeading(false, "");
    this.statusText.hidden = false;
    this.statusText.textContent = TEXT.HISTORY_ROOM_HINT;
  }

  showGamesHeading(isVisible, title) {
    this.gamesTitle.hidden = !isVisible;
    this.gamesTitle.textContent = title;
    this.statusText.hidden = !isVisible;
  }

  selectPlayer(playerId) {
    this.playerId = playerId;
    this.playerIdText.textContent = TEXT.PLAYER_ID(playerId);
    this.clearResults();
    this.loadGames(1);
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

  changePage(page) {
    if (this.mode === MODES.ROOM) {
      this.showRoomPage(page);
      return;
    }
    this.loadGames(page);
  }

  async loadGames(page) {
    const request = ++this.gamesRequest;
    this.statusText.textContent = TEXT.HISTORY_LOADING;
    const result = await this.props.api.getPlayerGames(this.playerId, page, HISTORY_PAGE_SIZE);
    if (request !== this.gamesRequest) {
      return;
    }
    if (!result.ok || !result.data || !Array.isArray(result.data.list)) {
      this.gamesTable.update({ list: [], page: 1, size: HISTORY_PAGE_SIZE, total: 0 });
      this.statusText.textContent = result.msg;
      return;
    }
    const { list, total } = result.data;
    this.gamesTable.update({ list, page, size: HISTORY_PAGE_SIZE, total });

    this.statusText.textContent = list.length === 0 ? result.msg : TEXT.HISTORY_SELECT_GAME;
  }

  async searchRoom() {
    const key = RoomKey.normalize(this.roomInput.value);
    const error = RoomKey.validate(key);
    this.showRoomError(error || "");
    if (error) {
      return;
    }
    this.clearResults();
    const request = ++this.gamesRequest;
    this.showGamesHeading(true, TEXT.HISTORY_ROUNDS(key));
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
    this.statusText.textContent = TEXT.HISTORY_SELECT_GAME;
  }

  showRoomPage(page) {
    const start = (page - 1) * HISTORY_PAGE_SIZE;
    this.gamesTable.update({
      list: this.roomGames.slice(start, start + HISTORY_PAGE_SIZE),
      page,
      size: HISTORY_PAGE_SIZE,
      total: this.roomGames.length,
      numberLabel: TEXT.COL_ROUND,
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
    this.movesTitle.textContent = `${TEXT.HISTORY_MOVES}: ${gameId}`;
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
