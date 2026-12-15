import { PHASES } from "../config/game.js?v=20261215a";

export class ScreenManager {
  constructor({ homePage, historyPage, lobbyPage, gamePage }) {
    this.homePage = homePage;
    this.historyPage = historyPage;
    this.lobbyPage = lobbyPage;
    this.gamePage = gamePage;
    this.isHistoryOpen = false;
  }

  openHistory(state) {
    this.isHistoryOpen = true;
    this.historyPage.open();
    this.update(state);
  }

  closeHistory(state) {
    this.isHistoryOpen = false;
    this.update(state);
  }

  update(state) {
    const isHome = state.phase === PHASES.HOME;
    const isLobby = state.phase === PHASES.LOBBY;
    if (!isHome) {
      this.isHistoryOpen = false;
    }
    const isHistory = isHome && this.isHistoryOpen;
    const isGame = !isHome && !isLobby;
    this.homePage.show(isHome && !isHistory);
    this.historyPage.show(isHistory);
    this.lobbyPage.show(isLobby);
    this.gamePage.show(isGame);
    if (isLobby) {
      this.lobbyPage.update(state);
    }
    if (isGame) {
      this.gamePage.update(state);
    }
  }
}
