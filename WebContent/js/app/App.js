import { TEXT } from "../config/text.js?v=20261215a";
import { HistoryApi } from "../api/HistoryApi.js?v=20261215a";
import { ServletApi } from "../api/ServletApi.js?v=20261215a";
import { Modal } from "../components/Modal.js?v=20261215a";
import { Toast } from "../components/Toast.js?v=20261215a";
import { UIComponent } from "../components/UIComponent.js?v=20261215a";
import { GameController } from "../game/GameController.js?v=20261215a";
import { MoveRecorder } from "../game/MoveRecorder.js?v=20261215a";
import { GamePage } from "../pages/GamePage.js?v=20261215a";
import { HistoryPage } from "../pages/HistoryPage.js?v=20261215a";
import { HomePage } from "../pages/HomePage.js?v=20261215a";
import { LobbyPage } from "../pages/LobbyPage.js?v=20261215a";
import { copyText } from "../utils/clipboard.js?v=20261215a";
import { ModalController } from "./ModalController.js?v=20261215a";
import { ScreenManager } from "./ScreenManager.js?v=20261215a";

export class App extends UIComponent {
  initializeElements() {
    const historyApi = new HistoryApi();
    this.game = new GameController(new ServletApi(), new MoveRecorder(historyApi));
    this.container = document.createElement("main");
    this.modal = new Modal();
    this.toast = new Toast();
    this.modals = new ModalController({
      game: this.game,
      modal: this.modal,
      runAction: (action) => this.runAction(action),
    });
    this.homePage = new HomePage({
      onSubmit: (mode, key, name) => this.handleHomeSubmit(mode, key, name),
      onHowToPlay: () => this.modals.openHowToPlay(),
      onHistory: () => this.screens.openHistory(this.game.getState()),
    });
    this.historyPage = new HistoryPage({
      api: historyApi,
      onBack: () => this.screens.closeHistory(this.game.getState()),
    });
    this.lobbyPage = new LobbyPage({
      onCopy: (code) => this.copyRoomCode(code),
      onCancel: () => this.game.leaveGame(),
    });
    this.gamePage = new GamePage({
      onCellClick: (index) => this.game.playCell(index),
      onCopy: (code) => this.copyRoomCode(code),
      onRestart: () => this.modals.confirmRestart(),
      onLeave: () => this.modals.confirmLeave(),
    });
    this.screens = new ScreenManager({
      homePage: this.homePage,
      historyPage: this.historyPage,
      lobbyPage: this.lobbyPage,
      gamePage: this.gamePage,
    });
  }

  setAttributes() {
    this.container.id = "app-container";
    this.container.classList.add("app");
  }

  appendElements() {
    this.homePage.render(this.container);
    this.historyPage.render(this.container);
    this.lobbyPage.render(this.container);
    this.gamePage.render(this.container);
    this.modal.render(this.container);
    this.toast.render(this.container);
  }

  bindEvents() {
    this.game.addEventListener("change", (event) => this.update(event.detail));
    this.game.addEventListener("toast", (event) => {
      this.toast.showMessage(event.detail.message, event.detail.type);
    });
    this.game.addEventListener("reject", (event) => {
      this.gamePage.shake(event.detail.index);
      this.toast.showMessage(event.detail.message, "error");
    });
  }

  start() {
    this.update(this.game.getState());
    this.game.resumeSaved();
  }

  update(state) {
    this.screens.update(state);
    this.modals.sync(state);
  }

  handleHomeSubmit(mode, key, name) {
    if (mode === "join") {
      return this.game.joinRoom(key, name);
    }
    if (mode === "watch") {
      return this.game.watchRoom(key);
    }
    return this.game.createRoom(key, name);
  }

  async runAction(action) {
    try {
      await action();
    } catch (error) {
      this.toast.showMessage(error.message, "error");
    }
  }

  async copyRoomCode(code) {
    await copyText(code);
    this.toast.showMessage(TEXT.COPIED);
  }
}
