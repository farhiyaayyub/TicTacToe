import { OUTCOME, PHASES, ROLES } from "../config/game.js?v=20261215c";
import { TEXT } from "../config/text.js?v=20261215c";
import { HowToPlay } from "../components/HowToPlay.js?v=20261215c";
import { Scoreboard } from "../components/Scoreboard.js?v=20261215c";

const STATE_MODALS = Object.freeze({
  [PHASES.REMATCH_WAIT]: "rematch",
  [PHASES.RESTART_WAIT]: "restart",
  [PHASES.ENDED]: "ended",
});

export class ModalController {
  constructor({ game, modal, runAction }) {
    this.game = game;
    this.modal = modal;
    this.runAction = runAction;
    this.stateModal = null;
    this.resultScoreboard = new Scoreboard({ isCompact: true });
    this.howToPlay = new HowToPlay();
  }

  static getStateModal(state) {
    if (state.phase === PHASES.ROUND_OVER && state.resultVisible) {
      return "result";
    }
    return STATE_MODALS[state.phase] || null;
  }

  sync(state) {
    const next = ModalController.getStateModal(state);
    if (next === this.stateModal) {
      return;
    }
    this.stateModal = next;
    const openers = {
      result: () => this.openResult(state),
      rematch: () => this.openWaiting(TEXT.REMATCH_TITLE, TEXT.REMATCH_MSG),
      restart: () => this.openWaiting(TEXT.RESTART_TITLE, TEXT.RESTART_MSG),
      ended: () => this.openEnded(state),
    };
    if (next) {
      openers[next]();
    } else {
      this.modal.close();
    }
  }

  openResult(state) {
    this.resultScoreboard.update(state);
    const isSpectator = state.role === ROLES.SPECTATOR;
    const { badge, tone, title, message } = ModalController.getResultText(state, isSpectator);
    const buttons = isSpectator
      ? [
          { label: TEXT.KEEP_WATCHING, onClick: () => this.modal.close() },
          { label: TEXT.STOP_WATCHING, variant: "secondary", onClick: () => this.game.leaveGame() },
        ]
      : [
          { label: TEXT.PLAY_AGAIN, onClick: () => this.runAction(() => this.game.playAgain()) },
          { label: TEXT.LEAVE, variant: "secondary", onClick: () => this.confirmLeave() },
        ];
    this.modal.open({ badge, tone, title, message, buttons, content: this.resultScoreboard.container });
  }

  static getResultText(state, isSpectator) {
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

  closeUserModal() {
    this.modal.close();
    this.stateModal = null;
    this.sync(this.game.getState());
  }

  openUserModal(options) {
    this.modal.open({ ...options, dismissible: true, onDismiss: () => this.closeUserModal() });
  }

  confirmLeave() {
    if (this.game.getState().role === ROLES.SPECTATOR) {
      this.game.leaveGame();
      return;
    }
    this.openUserModal({
      badge: "?",
      tone: "warn",
      title: TEXT.CONFIRM_LEAVE_TITLE,
      message: TEXT.CONFIRM_LEAVE_MSG,
      buttons: [
        { label: TEXT.STAY, variant: "secondary", onClick: () => this.closeUserModal() },
        { label: TEXT.LEAVE, variant: "danger", onClick: () => this.leaveFromUserModal() },
      ],
    });
  }

  leaveFromUserModal() {
    this.modal.close();
    this.stateModal = null;
    this.game.leaveGame();
  }

  confirmRestart() {
    this.openUserModal({
      badge: "?",
      title: TEXT.CONFIRM_RESTART_TITLE,
      message: TEXT.CONFIRM_RESTART_MSG,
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
    this.openUserModal({
      type: "how-to",
      title: TEXT.HOW_TO_PLAY,
      content: this.howToPlay.container,
      buttons: [{ label: TEXT.GOT_IT, onClick: () => this.closeUserModal() }],
    });
  }
}
