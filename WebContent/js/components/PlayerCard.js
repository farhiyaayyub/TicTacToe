import { TEXT } from "../config/text.js?v=20261215a";
import { UIComponent } from "./UIComponent.js?v=20261215a";

export class PlayerCard extends UIComponent {
  initializeElements() {
    this.container = document.createElement("div");
    this.badge = document.createElement("span");
    this.info = document.createElement("div");
    this.nameText = document.createElement("span");
    this.detailText = document.createElement("span");
    this.scoreBox = document.createElement("div");
    this.scoreValue = document.createElement("span");
    this.scoreLabel = document.createElement("span");
  }

  setAttributes() {
    const markClass = `is-${this.props.mark.toLowerCase()}`;
    this.container.classList.add("player-card", markClass);

    this.badge.classList.add("mark-badge", markClass);
    this.badge.textContent = this.props.mark;
    this.badge.setAttribute("aria-hidden", "true");

    this.info.classList.add("player-info");
    this.nameText.classList.add("player-name");
    this.detailText.classList.add("player-detail");

    this.scoreBox.classList.add("player-score");
    this.scoreBox.hidden = !this.props.showScore;
    this.scoreValue.classList.add("player-score-value");
    this.scoreValue.textContent = "0";
    this.scoreLabel.classList.add("player-score-label");
    this.scoreLabel.textContent = TEXT.WINS;
  }

  appendElements() {
    this.container.append(this.badge);

    this.container.append(this.info);
    this.info.append(this.nameText);
    this.info.append(this.detailText);

    this.container.append(this.scoreBox);
    this.scoreBox.append(this.scoreValue);
    this.scoreBox.append(this.scoreLabel);
  }

  update({ name, detail, score = 0, isActive = false, isReady = false }) {
    this.nameText.textContent = name;
    this.detailText.textContent = detail;
    this.scoreValue.textContent = String(score);
    this.container.classList.toggle("is-active", isActive);
    this.container.classList.toggle("is-ready", isReady);
  }
}
