/* =====================================================================
 main.js - entry point of the app (loaded by index.html)

 Contains the App class. It creates the GameController, the three pages
 (Home, Lobby, Game), the Modal and the Toast, and puts them in <div id="app">.
 Every time the game state changes, App shows the right page and opens or
 closes the right pop-up (win / lose / draw, waiting, opponent left,
 leave and restart confirmations, How to Play). It also copies the room code.
 ===================================================================== */

import { OUTCOME, PHASES, ROLES, TEXT } from "./utils/config.js?v=20261210c";
import { ApiService } from "./game/ApiService.js?v=20261210c";
import { GameController } from "./game/GameController.js?v=20261210c";
import { HomePage } from "./pages/HomePage.js?v=20261210c";
import { LobbyPage } from "./pages/LobbyPage.js?v=20261210c";
import { GamePage } from "./pages/GamePage.js?v=20261210c";
import { HowToPlay, Modal, Scoreboard, Toast, UIComponent } from "./utils/helpers.js?v=20261210c";

// The App: builds the pages, listens to the GameController and picks the page and pop-up to show.
class App extends UIComponent {
  constructor() {
    super();
    this.update(this.game.getState());
  }

  // Step 1: Create and initialize variables
  initializeElements() {
    this.game = new GameController(new ApiService());
    this.stateModal = null; // which game pop-up is open: 'result', 'rematch', ...
    this.container = document.createElement("main");
    this.homePage = new HomePage({
      onSubmit: (mode, key) => this.handleHomeSubmit(mode, key),
      onHowToPlay: () => this.openHowToPlay(),
    });
    this.lobbyPage = new LobbyPage({
      onCopy: (code) => this.copyRoomCode(code),
      onCancel: () => this.game.leaveGame(),
    });
    this.gamePage = new GamePage({
      onCellClick: (index) => this.game.playCell(index),
      onCopy: (code) => this.copyRoomCode(code),
      onRestart: () => this.confirmRestart(),
      onLeave: () => this.confirmLeave(),
    });
    this.resultScoreboard = new Scoreboard({ isCompact: true });
    this.howToPlay = new HowToPlay();
    this.modal = new Modal();
    this.toast = new Toast();
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "app-container";
    this.container.classList.add("app");
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.homePage.render(this.container);
    this.lobbyPage.render(this.container);
    this.gamePage.render(this.container);
    this.modal.render(this.container);
    this.toast.render(this.container);
  }

  // Step 4: Add event listeners
  bindEvents() {
    this.modal.onDismiss = () => this.closeUserModal();
    this.game.addEventListener("change", (event) => this.update(event.detail));
    this.game.addEventListener("toast", (event) => {
      this.toast.showMessage(event.detail.message, event.detail.type);
    });
    this.game.addEventListener("reject", (event) => {
      this.gamePage.board.shake(event.detail.index);
      this.toast.showMessage(event.detail.message, "error");
    });
  }

  // =================================================================
  // Pages
  // =================================================================

  update(state) {
    const isHome = state.phase === PHASES.HOME;
    const isLobby = state.phase === PHASES.LOBBY;
    this.homePage.show(isHome);
    this.lobbyPage.show(isLobby);
    this.gamePage.show(!isHome && !isLobby);
    if (isLobby) {
      this.lobbyPage.update(state);
    }
    if (!isHome && !isLobby) {
      this.gamePage.update(state);
    }
    this.syncModal(state);
  }

  handleHomeSubmit(mode, key) {
    if (mode === "join") {
      return this.game.joinRoom(key);
    }
    if (mode === "watch") {
      return this.game.watchRoom(key);
    }
    return this.game.createRoom(key);
  }

  // =================================================================
  // Pop-ups
  // =================================================================

  getStateModal(state) {
    if (state.awayExpired && state.role === ROLES.PLAYER && state.phase !== PHASES.ENDED) {
      return "away";
    }
    if (state.phase === PHASES.ROUND_OVER && state.resultVisible) {
      return "result";
    }
    const modals = {
      [PHASES.REMATCH_WAIT]: "rematch",
      [PHASES.RESTART_WAIT]: "restart",
      [PHASES.ENDED]: "ended",
    };
    return modals[state.phase] || null;
  }

  // Opens or closes the game pop-up when the phase changes.
  syncModal(state) {
    const next = this.getStateModal(state);
    if (next === this.stateModal) {
      return;
    }
    this.stateModal = next;
    const openers = {
      result: () => this.openResult(state),
      rematch: () => this.openWaiting(TEXT.REMATCH_TITLE, TEXT.REMATCH_MSG),
      restart: () => this.openWaiting(TEXT.RESTART_TITLE, TEXT.RESTART_MSG),
      ended: () => this.openEnded(state),
      away: () => this.openAwayExpired(),
    };
    if (next) {
      openers[next]();
    } else {
      this.modal.close();
    }
  }

  // Closes a pop-up the user opened and brings back the game pop-up if there is one.
  closeUserModal() {
    this.modal.close();
    this.stateModal = null;
    this.syncModal(this.game.getState());
  }

  openResult(state) {
    this.resultScoreboard.update(state);
    const isSpectator = state.role === ROLES.SPECTATOR;
    const { badge, tone, title, message } = this.getResultText(state, isSpectator);
    const buttons = isSpectator
      ? [
          { label: TEXT.KEEP_WATCHING, onClick: () => this.modal.close() },
          { label: TEXT.STOP_WATCHING, variant: "secondary", onClick: () => this.game.leaveGame() },
        ]
      : [
          { label: TEXT.PLAY_AGAIN, onClick: () => this.runAction(() => this.game.playAgain()) },
          { label: TEXT.LEAVE, variant: "secondary", onClick: () => this.confirmLeave() },
        ];
    this.modal.open({
      badge,
      tone,
      title,
      message,
      buttons,
      content: this.resultScoreboard.container,
    });
  }

  getResultText(state, isSpectator) {
    const { outcome, myMark } = state;
    if (outcome.status === OUTCOME.DRAW) {
      return { badge: "=", tone: "draw", title: TEXT.RESULT_DRAW, message: TEXT.RESULT_DRAW_MSG };
    }
    const badge = isSpectator ? outcome.mark : myMark;
    const tone = badge.toLowerCase();
    if (isSpectator) {
      const name = Scoreboard.getPlayerName(state, outcome.mark);
      const title = TEXT.RESULT_PLAYER_WINS(`${name} (${outcome.mark})`);
      return { badge, tone, title, message: TEXT.RESULT_SPECTATOR_MSG };
    }
    if (outcome.mark === myMark) {
      return { badge, tone, title: TEXT.RESULT_WIN, message: TEXT.RESULT_WIN_MSG };
    }
    return { badge, tone: "lose", title: TEXT.RESULT_LOSE, message: TEXT.RESULT_LOSE_MSG };
  }

  openWaiting(title, message) {
    this.modal.open({
      badge: "…",
      title,
      message,
      loading: true,
      buttons: [{ label: TEXT.LEAVE, variant: "secondary", onClick: () => this.game.leaveGame() }],
    });
  }

  openEnded(state) {
    const isSpectator = state.role === ROLES.SPECTATOR;
    this.modal.open({
      badge: "!",
      tone: "warn",
      title: isSpectator ? TEXT.ENDED_SPECTATOR_TITLE : TEXT.ENDED_TITLE,
      message: isSpectator ? TEXT.ENDED_SPECTATOR_MSG : TEXT.ENDED_MSG,
      buttons: [{ label: TEXT.BACK_HOME, onClick: () => this.game.leaveGame() }],
    });
  }

  // The disconnected opponent did not come back in time: the player chooses.
  openAwayExpired() {
    this.modal.open({
      badge: "!",
      tone: "warn",
      title: TEXT.AWAY_EXPIRED_TITLE,
      message: TEXT.AWAY_EXPIRED_MSG,
      buttons: [
        { label: TEXT.KEEP_WAITING, variant: "secondary", onClick: () => this.game.keepWaiting() },
        { label: TEXT.LEAVE, variant: "danger", onClick: () => this.game.leaveGame() },
      ],
    });
  }

  confirmLeave() {
    const state = this.game.getState();
    if (state.role === ROLES.SPECTATOR) {
      this.game.leaveGame();
      return;
    }
    this.modal.open({
      badge: "?",
      tone: "warn",
      title: TEXT.CONFIRM_LEAVE_TITLE,
      message: TEXT.CONFIRM_LEAVE_MSG,
      dismissible: true,
      buttons: [
        { label: TEXT.STAY, variant: "secondary", onClick: () => this.closeUserModal() },
        { label: TEXT.LEAVE, variant: "danger", onClick: () => this.leaveFromUserModal() },
      ],
    });
  }

  // The Leave pop-up is not a game pop-up, so syncModal does not close it by itself.
  leaveFromUserModal() {
    this.modal.close();
    this.stateModal = null;
    this.game.leaveGame();
  }

  confirmRestart() {
    this.modal.open({
      badge: "?",
      title: TEXT.CONFIRM_RESTART_TITLE,
      message: TEXT.CONFIRM_RESTART_MSG,
      dismissible: true,
      buttons: [
        { label: TEXT.CANCEL, variant: "secondary", onClick: () => this.closeUserModal() },
        { label: TEXT.RESTART, onClick: () => this.restartRound() },
      ],
    });
  }

  restartRound() {
    this.closeUserModal();
    this.runAction(() => this.game.restartRound());
  }

  openHowToPlay() {
    this.modal.open({
      type: "how-to",
      badge: "",
      title: TEXT.HOW_TO_PLAY,
      content: this.howToPlay.container,
      dismissible: true,
      buttons: [{ label: TEXT.GOT_IT, onClick: () => this.closeUserModal() }],
    });
  }

  // Runs a server action from a button and shows any error as a toast.
  async runAction(action) {
    try {
      await action();
    } catch (error) {
      this.toast.showMessage(error.message, "error");
    }
  }

  // Copy room code
  async copyRoomCode(code) {
    try {
      await navigator.clipboard.writeText(code);
    } catch (error) {
      this.copyWithTextarea(code);
    }
    this.toast.showMessage(TEXT.COPIED);
  }

  copyWithTextarea(code) {
    const textarea = document.createElement("textarea");
    textarea.value = code;
    textarea.classList.add("visually-hidden");
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}

const app = new App();
app.render("app");

app.game.resumeSavedSession();
