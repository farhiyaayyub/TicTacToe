import { HISTORY_PAGE_SIZE } from "../config/server.js?v=20261215d";
import { TEXT } from "../config/text.js?v=20261215d";
import { GamesTable } from "../components/GamesTable.js?v=20261215d";
import { MovesTable } from "../components/MovesTable.js?v=20261215d";
import { ReplayBoard } from "../components/ReplayBoard.js?v=20261215d";
import { UIComponent, createButton } from "../components/UIComponent.js?v=20261215d";
import { PlayerProfile } from "../game/PlayerProfile.js?v=20261215d";

export class HistoryPage extends UIComponent {
  initializeElements() {
    this.gamesRequest = 0;
    this.movesRequest = 0;
    this.container = document.createElement("section");
    this.card = document.createElement("div");
    this.header = document.createElement("div");
    this.titleGroup = document.createElement("div");
    this.title = document.createElement("h2");
    this.subtitle = document.createElement("p");
    this.backButton = createButton(TEXT.BACK, ["btn-secondary", "btn-small", "history-back"]);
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
    this.statusText = document.createElement("p");
    this.gamesTitle = document.createElement("h3");
    this.gamesTable = new GamesTable({
      onPage: (page) => this.loadGames(page),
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
    this.statusText.classList.add("history-status");
    this.statusText.setAttribute("role", "status");
    this.gamesTitle.classList.add("history-subtitle");
    this.gamesTitle.textContent = TEXT.HISTORY_GAMES;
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

    this.card.append(this.playerPanel);
    this.playerPanel.append(this.playerLabel);
    this.playerPanel.append(this.playerSelect);
    this.playerPanel.append(this.playerIdText);

    this.card.append(this.emptyBox);
    this.emptyBox.append(this.emptyMarks);
    this.emptyMarks.append(this.emptyX);
    this.emptyMarks.append(this.emptyO);
    this.emptyBox.append(this.emptyTitle);
    this.emptyBox.append(this.emptyText);
    this.emptyBox.append(this.playButton);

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
  }

  goBack() {
    this.replay.stop();
    this.props.onBack();
  }

  open() {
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
    this.gamesTitle.hidden = !hasPlayers;
    this.statusText.hidden = !hasPlayers;
    this.emptyBox.hidden = hasPlayers;
    if (!hasPlayers) {
      this.clearResults();
      return;
    }
    const selected = players.some((p) => p.id === lastId) ? lastId : players[0].id;
    this.playerSelect.value = selected;
    this.selectPlayer(selected);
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
    this.replay.stop();
    this.gamesTable.select("");
    this.gamesTable.update({ list: [], page: 1, size: HISTORY_PAGE_SIZE, total: 0 });
    this.movesBlock.hidden = true;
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
