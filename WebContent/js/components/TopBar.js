import { ROLES } from "../config/game.js?v=20261215c";
import { TEXT } from "../config/text.js?v=20261215c";
import { UIComponent, createButton } from "./UIComponent.js?v=20261215c";

export class TopBar extends UIComponent {
  initializeElements() {
    this.container = document.createElement("header");
    this.brand = document.createElement("span");
    this.roomChip = document.createElement("div");
    this.roomLabel = document.createElement("span");
    this.roomCode = document.createElement("strong");
    this.copyButton = createButton(TEXT.COPY, ["btn-secondary", "btn-small"]);
    this.roundTag = document.createElement("span");
  }

  setAttributes() {
    this.container.classList.add("top-bar");
    this.brand.classList.add("brand");
    this.brand.textContent = TEXT.APP_TITLE;
    this.roomChip.classList.add("room-chip");
    this.roomLabel.classList.add("room-chip-label");
    this.roomLabel.textContent = TEXT.ROOM;
    this.roomCode.classList.add("room-chip-code");
    this.roundTag.classList.add("round-tag");
  }

  appendElements() {
    this.container.append(this.brand);
    this.container.append(this.roomChip);
    this.roomChip.append(this.roomLabel);
    this.roomChip.append(this.roomCode);
    this.roomChip.append(this.copyButton);
    this.container.append(this.roundTag);
  }

  bindEvents() {
    this.copyButton.addEventListener("click", () => this.props.onCopy(this.roomCode.textContent));
  }

  update(state) {
    const isSpectator = state.role === ROLES.SPECTATOR;
    const round = `${TEXT.ROUND} ${state.round}`;
    this.roomCode.textContent = state.baseKey;
    this.copyButton.hidden = isSpectator;
    this.roundTag.textContent = isSpectator ? `${TEXT.SPECTATING} · ${round}` : round;
  }
}
