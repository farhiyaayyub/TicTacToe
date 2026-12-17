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

// Two views that each fit on one screen: the list of games, and one game (replay + moves).
export class HistoryPage extends UIComponent {
  initializeElements() {
    this.games = [];
    this.roomHistory = new RoomHistory(this.props.api);
    this.listRequest = 0;
    this.movesRequest = 0;
    this.container = document.createElement("section");
    this.card = document.createElement("div");
    this.header = document.createElement("div");
    this.titleGroup = document.createElement("div");
    this.title = document.createElement("h2");
    this.subtitle = document.createElement("p");
    this.backButton = createButton(TEXT.BACK, ["btn-secondary", "btn-small", "history-back"]);

    this.listView = document.createElement("div");
    this.roomForm = document.createElement("form");
    this.roomLabel = document.createElement("label");
    this.roomRow = document.createElement("div");
    this.roomInput = document.createElement("input");
    this.searchButton = document.createElement("button");
    this.roomError = document.createElement("p");
    this.listHead = document.createElement("div");
    this.listTitle = document.createElement("h3");
    this.mineButton = createButton(TEXT.HISTORY_SHOW_MINE, ["btn-secondary", "btn-small"]);
    this.listStatus = document.createElement("p");
    this.gamesTable = new GamesTable({
      showRoom: true,
      onPage: (page) => this.showPage(page),
      onSelect: (gameId) => this.openGame(gameId),
    });

    this.gameView = document.createElement("div");
    this.gameHead = document.createElement("div");
    this.listButton = createButton(TEXT.HISTORY_ALL_GAMES, ["btn-secondary", "btn-small"]);
    this.movesTitle = document.createElement("h3");
    this.movesStatus = document.createElement("p");
    this.gameBody = document.createElement("div");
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

    this.listView.classList.add("history-view", "history-list");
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
    this.listHead.classList.add("history-list-head");
    this.listTitle.classList.add("history-subtitle");
    this.mineButton.hidden = true;
    this.listStatus.classList.add("history-status", "history-list-status");
    this.listStatus.setAttribute("role", "status");

    this.gameView.classList.add("history-view", "history-game");
    this.gameView.hidden = true;
    this.gameHead.classList.add("history-list-head");
    this.movesTitle.classList.add("history-subtitle");
    this.movesStatus.classList.add("history-status");
    this.movesStatus.setAttribute("role", "status");
    this.gameBody.classList.add("history-game-body");
  }

  appendElements() {
    this.container.append(this.card);
    this.card.append(this.header);
    this.header.append(this.titleGroup);
    this.titleGroup.append(this.title);
    this.titleGroup.append(this.subtitle);
    this.header.append(this.backButton);

    this.card.append(this.listView);
    this.listView.append(this.roomForm);
    this.roomForm.append(this.roomLabel);
    this.roomForm.append(this.roomRow);
    this.roomRow.append(this.roomInput);
    this.roomRow.append(this.searchButton);
    this.roomForm.append(this.roomError);
    this.listView.append(this.listHead);
    this.listHead.append(this.listTitle);
    this.listHead.append(this.mineButton);
    this.listView.append(this.listStatus);
    this.gamesTable.render(this.listView);

    this.card.append(this.gameView);
    this.gameView.append(this.gameHead);
    this.gameHead.append(this.movesTitle);
    this.gameHead.append(this.listButton);
    this.gameView.append(this.movesStatus);
    this.gameView.append(this.gameBody);
    this.replay.render(this.gameBody);
    this.movesTable.render(this.gameBody);
  }

  bindEvents() {
    this.backButton.addEventListener("click", () => this.goBack());
    this.mineButton.addEventListener("click", () => this.loadMyGames());
    this.listButton.addEventListener("click", () => this.showList());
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
    this.roomInput.value = "";
    this.showRoomError("");
    this.showList();
    this.loadMyGames();
  }

  // The games of the players of this browser: GET /players/{playerid}/games.
  async loadMyGames() {
    this.roomInput.value = "";
    this.showRoomError("");
    const result = await this.loadList(TEXT.HISTORY_MY_GAMES, false,
      () => this.roomHistory.findPlayerGames(PlayerProfile.allIds()));
    if (result && result.ok && result.games.length === 0) {
      this.listStatus.textContent = TEXT.HISTORY_NO_GAMES;
    }
  }

  // The games of any room: GET /games/{gameid} for round 1, 2, 3 ...
  async searchRoom() {
    const key = RoomKey.normalize(this.roomInput.value);
    const error = RoomKey.validate(key);
    this.showRoomError(error || "");
    if (error) {
      return;
    }
    this.searchButton.disabled = true;
    const result = await this.loadList(TEXT.HISTORY_ROOM_GAMES(key), true,
      () => this.roomHistory.findGames(key));
    this.searchButton.disabled = false;
    if (result && result.ok && result.games.length === 0) {
      this.listStatus.textContent = TEXT.HISTORY_ROOM_EMPTY(key);
    }
  }

  async loadList(title, isRoom, find) {
    const request = ++this.listRequest;
    this.showList();
    this.games = [];
    this.showPage(1);
    this.listTitle.textContent = title;
    this.mineButton.hidden = !isRoom;
    this.listStatus.hidden = false;
    this.listStatus.textContent = TEXT.HISTORY_LOADING;
    const result = await find();
    if (request !== this.listRequest) {
      return null;
    }
    if (!result.ok) {
      this.listStatus.textContent = result.msg;
      return result;
    }
    this.games = result.games;
    this.showPage(1);
    this.listStatus.hidden = this.games.length > 0;
    return result;
  }

  showPage(page) {
    const start = (page - 1) * HISTORY_PAGE_SIZE;
    this.gamesTable.update({
      list: this.games.slice(start, start + HISTORY_PAGE_SIZE),
      page,
      size: HISTORY_PAGE_SIZE,
      total: this.games.length,
    });
  }

  showList() {
    this.movesRequest += 1;
    this.replay.stop();
    this.gameView.hidden = true;
    this.listView.hidden = false;
    this.subtitle.hidden = false;
  }

  showRoomError(message) {
    this.roomError.textContent = message;
    this.roomInput.classList.toggle("has-error", message !== "");
    this.roomInput.setAttribute("aria-invalid", String(message !== ""));
  }

  // GET /games/{gameid}, then the moves in ascending datesave and the replay.
  async openGame(gameId) {
    const request = ++this.movesRequest;
    this.gamesTable.select(gameId);
    const game = this.games.find((item) => item.gameid === gameId);
    this.listView.hidden = true;
    this.subtitle.hidden = true;
    this.gameView.hidden = false;
    this.movesTitle.textContent = game && game.round
      ? TEXT.HISTORY_ROUND_MOVES(game.room, game.round)
      : TEXT.HISTORY_MOVES;
    this.movesStatus.hidden = false;
    this.movesStatus.textContent = TEXT.HISTORY_LOADING;
    this.movesTable.update([]);
    this.replay.stop();
    this.replay.load([]);
    this.replay.stop();
    const result = await this.props.api.getGameMoves(gameId);
    if (request !== this.movesRequest) {
      return;
    }
    if (!result.ok || !result.data || !Array.isArray(result.data.list)) {
      this.movesStatus.textContent = result.msg;
      return;
    }
    const moves = HistoryPage.sortByDate(result.data.list);
    this.movesStatus.hidden = true;
    this.movesTable.update(moves);
    this.replay.load(moves);
  }

  static sortByDate(moves) {
    return [...moves].sort((a, b) => String(a.datesave).localeCompare(String(b.datesave)));
  }
}
