import { PHASES, ROLES } from "../config/game.js?v=20261215d";
import { TEXT } from "../config/text.js?v=20261215d";
import { UIComponent, createButton } from "./UIComponent.js?v=20261215d";

export class GameActions extends UIComponent {
  initializeElements() {
    this.container = document.createElement("div");
    this.restartButton = createButton(TEXT.RESTART, ["btn-secondary"]);
    this.leaveButton = createButton(TEXT.LEAVE, ["btn-danger"]);
  }

  setAttributes() {
    this.container.classList.add("game-actions");
  }

  appendElements() {
    this.container.append(this.restartButton);
    this.container.append(this.leaveButton);
  }

  bindEvents() {
    this.restartButton.addEventListener("click", () => this.props.onRestart());
    this.leaveButton.addEventListener("click", () => this.props.onLeave());
  }

  update(state) {
    const isSpectator = state.role === ROLES.SPECTATOR;
    this.restartButton.hidden = isSpectator;
    this.restartButton.disabled = state.phase !== PHASES.PLAYING;
    this.leaveButton.textContent = isSpectator ? TEXT.STOP_WATCHING : TEXT.LEAVE;
  }
}
