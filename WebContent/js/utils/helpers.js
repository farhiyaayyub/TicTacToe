/* =====================================================================
 helpers.js - the base class and the shared UI components

 UIComponent: base class of every page and component. Its constructor runs
   initializeElements -> setAttributes -> appendElements -> bindEvents,
   and render() adds the component to the page.
 PlayerCard: one player (mark badge, name, status, score).
 Scoreboard: X wins, draws, O wins (game page and the result pop-up).
 HowToPlay: the numbered steps (home page and the How to Play pop-up).
 Modal: one <dialog> reused for every pop-up.
 Toast: short message at the bottom (invalid move, copied, connection).
 ===================================================================== */

import { HOW_TO_PLAY_STEPS, MARKS, OUTCOME, PHASES, ROLES, TEXT, TOAST_MS } from "./config.js";
import { GameRules } from "../game/GameRules.js";

// =====================================================================
// UIComponent: the base class of every page and component.
// A child class only writes initializeElements / setAttributes / appendElements.
// =====================================================================
export class UIComponent {
  constructor(props = {}) {
    this.props = props;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
    this.bindEvents();
  }

  // Step 1: Create and initialize variables
  initializeElements() {}

  // Step 2: Set attributes and properties for elements
  setAttributes() {}

  // Step 3: Append elements to build the DOM structure
  appendElements() {}

  // Step 4: Add event listeners (optional)
  bindEvents() {}

  show(isVisible) {
    this.container.hidden = !isVisible;
  }

  // Render the component to a target: an element id ('app') or an element.
  render(target) {
    const parent = typeof target === "string" ? document.getElementById(target) : target;
    if (parent) {
      parent.append(this.container);
    } else {
      console.error("Target element not found");
    }
  }
}

// =====================================================================
// PlayerCard: one player (used by the lobby and the scoreboard).
// props = { mark: 'X' | 'O', showScore: boolean }
// =====================================================================
export class PlayerCard extends UIComponent {
  // Step 1: Create and initialize variables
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

  // Step 2: Set attributes and properties for elements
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
    this.scoreLabel.textContent = "wins";
  }

  // Step 3: Append elements to build the DOM structure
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

// =====================================================================
// Scoreboard: X wins, draws, O wins (game page and the result pop-up).
// props = { isCompact: boolean }
// =====================================================================
export class Scoreboard extends UIComponent {
  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("div");
    this.cardX = new PlayerCard({ mark: MARKS.X, showScore: true });
    this.drawsBox = document.createElement("div");
    this.drawsValue = document.createElement("span");
    this.drawsLabel = document.createElement("span");
    this.cardO = new PlayerCard({ mark: MARKS.O, showScore: true });
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.classList.add("scoreboard");
    this.container.classList.toggle("is-compact", Boolean(this.props.isCompact));
    this.container.setAttribute("aria-label", "Scoreboard");
    this.drawsBox.classList.add("draws-box");
    this.drawsValue.classList.add("draws-value");
    this.drawsValue.textContent = "0";
    this.drawsLabel.classList.add("draws-label");
    this.drawsLabel.textContent = TEXT.DRAWS;
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.cardX.render(this.container);

    this.container.append(this.drawsBox);
    this.drawsBox.append(this.drawsValue);
    this.drawsBox.append(this.drawsLabel);

    this.cardO.render(this.container);
  }

  update(state) {
    const { score, cells, outcome, phase } = state;
    const turnMark = GameRules.getNextMark(cells);
    const isPlaying = phase === PHASES.PLAYING && outcome.status === OUTCOME.PLAYING;
    [this.cardX, this.cardO].forEach((card) => {
      const { mark } = card.props;
      card.update({
        name: Scoreboard.getPlayerName(state, mark),
        detail: `plays ${mark}`,
        score: score[mark],
        isActive: !this.props.isCompact && isPlaying && turnMark === mark,
      });
    });
    this.drawsValue.textContent = String(score.draws);
  }

  // "You" / "Opponent" for players, "Player 1" / "Player 2" for spectators.
  static getPlayerName(state, mark) {
    if (state.role === ROLES.SPECTATOR) {
      return mark === MARKS.X ? TEXT.PLAYER_ONE : TEXT.PLAYER_TWO;
    }
    return mark === state.myMark ? TEXT.YOU : TEXT.OPPONENT;
  }
}

// =====================================================================
// HowToPlay: the numbered steps (home page and the pop-up).
// =====================================================================
export class HowToPlay extends UIComponent {
  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("ol");
    this.steps = HOW_TO_PLAY_STEPS.map(() => ({
      item: document.createElement("li"),
      number: document.createElement("span"),
      body: document.createElement("div"),
      title: document.createElement("strong"),
      text: document.createElement("span"),
    }));
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.classList.add("how-to-list");
    this.steps.forEach((step, index) => {
      step.item.classList.add("how-to-step");
      step.number.classList.add("how-to-number");
      step.number.textContent = String(index + 1);
      step.number.setAttribute("aria-hidden", "true");
      step.body.classList.add("how-to-body");
      step.title.textContent = HOW_TO_PLAY_STEPS[index].title;
      step.text.textContent = HOW_TO_PLAY_STEPS[index].text;
    });
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.steps.forEach((step) => {
      this.container.append(step.item);
      step.item.append(step.number);
      step.item.append(step.body);
      step.body.append(step.title);
      step.body.append(step.text);
    });
  }
}

// =====================================================================
// Modal: one <dialog> for every pop-up (win, lose, draw, leave, restart ...).
// =====================================================================
export class Modal extends UIComponent {
  // Step 1: Create and initialize variables
  initializeElements() {
    this.dismissible = true;
    this.container = document.createElement("dialog");
    this.box = document.createElement("div");
    this.badge = document.createElement("div");
    this.title = document.createElement("h2");
    this.message = document.createElement("p");
    this.spinner = document.createElement("div");
    this.content = document.createElement("div");
    this.actions = document.createElement("div");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.classList.add("modal");
    this.container.setAttribute("aria-labelledby", "modal-title");
    this.box.classList.add("modal-box");
    this.badge.classList.add("modal-badge");
    this.badge.setAttribute("aria-hidden", "true");
    this.title.id = "modal-title";
    this.title.classList.add("modal-title");
    this.message.classList.add("modal-message");
    this.spinner.classList.add("spinner");
    this.spinner.setAttribute("aria-hidden", "true");
    this.content.classList.add("modal-content");
    this.actions.classList.add("modal-actions");
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.container.append(this.box);
    this.box.append(this.badge);
    this.box.append(this.title);
    this.box.append(this.message);
    this.box.append(this.spinner);
    this.box.append(this.content);
    this.box.append(this.actions);
  }

  // Step 4: Add event listeners
  bindEvents() {
    // Esc closes only the pop-ups that are safe to close.
    this.container.addEventListener("cancel", (event) => {
      event.preventDefault();
      if (this.dismissible) {
        this.onDismiss();
      }
    });
  }

  // Called when the user presses Esc on a dismissible pop-up. main.js replaces it.
  onDismiss() {
    this.close();
  }

  open(options) {
    const { badge = "", tone = "info", title, message = "", content = null, type = "" } = options;
    this.dismissible = Boolean(options.dismissible);
    this.container.dataset.modalType = type;
    this.box.className = `modal-box tone-${tone}`;
    this.badge.textContent = badge;
    this.badge.hidden = badge === "";
    this.title.textContent = title;
    this.message.textContent = message;
    this.message.hidden = message === "";
    this.spinner.hidden = !options.loading;
    this.content.replaceChildren();
    if (content) {
      this.content.append(content);
    }
    this.content.hidden = content === null;
    this.setButtons(options.buttons || []);
    if (!this.container.open) {
      this.container.showModal();
    }
  }

  setButtons(buttons) {
    const elements = buttons.map(({ label, variant = "primary", onClick }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.classList.add("btn", `btn-${variant}`);
      button.textContent = label;
      button.addEventListener("click", onClick);
      return button;
    });
    this.actions.replaceChildren(...elements);
    this.actions.hidden = elements.length === 0;
  }

  close() {
    if (this.container.open) {
      this.container.close();
    }
  }
}

// =====================================================================
// Toast: short messages at the bottom (invalid move, copied, connection).
// =====================================================================
export class Toast extends UIComponent {
  // Step 1: Create and initialize variables
  initializeElements() {
    this.hideTimer = null;
    this.container = document.createElement("div");
    this.message = document.createElement("span");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.classList.add("toast");
    this.container.setAttribute("role", "status");
    this.container.setAttribute("aria-live", "polite");
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.container.append(this.message);
  }

  showMessage(text, type = "info") {
    this.message.textContent = text;
    this.container.classList.toggle("is-error", type === "error");
    this.container.classList.add("is-visible");
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.container.classList.remove("is-visible");
    }, TOAST_MS);
  }
}
