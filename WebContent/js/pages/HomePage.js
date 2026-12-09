/* =====================================================================
 HomePage.js - the landing page

 Shows the title, the How to Play steps and one card with three tabs:
 Create (Player 1, X), Join (Player 2, O) and Watch (spectator).
 Checks the room code before sending it, can generate a random code,
 and shows server errors under the input.
 ===================================================================== */

import { FORM_TEXT, ROOM_KEY_MAX, TEXT } from "../utils/config.js";
import { RoomKey } from "../game/GameRules.js";
import { HowToPlay, UIComponent } from "../utils/helpers.js";

const MODES = ["create", "join", "watch"];
const TAB_LABELS = { create: TEXT.TAB_CREATE, join: TEXT.TAB_JOIN, watch: TEXT.TAB_WATCH };

// Landing page: title, How to Play, and one card with three tabs (Create / Join / Watch).
// props = { onSubmit(mode, key) returns a Promise, onHowToPlay() }
export class HomePage extends UIComponent {
  constructor(props) {
    super(props);
    this.showMode(MODES[0]);
  }

  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("section");
    this.hero = document.createElement("div");
    this.title = document.createElement("h1");
    this.titleTic = document.createElement("span");
    this.titleTac = document.createElement("span");
    this.titleToe = document.createElement("span");
    this.tagline = document.createElement("p");
    this.howToButton = document.createElement("button");
    this.howToPanel = document.createElement("div");
    this.howToTitle = document.createElement("h2");
    this.howToPlay = new HowToPlay();

    this.card = document.createElement("div");
    this.tabs = document.createElement("div");
    this.tabButtons = MODES.map(() => document.createElement("button"));
    this.form = document.createElement("form");
    this.formTitle = document.createElement("h2");
    this.formDescription = document.createElement("p");
    this.label = document.createElement("label");
    this.inputRow = document.createElement("div");
    this.input = document.createElement("input");
    this.generateButton = document.createElement("button");
    this.errorText = document.createElement("p");
    this.submitButton = document.createElement("button");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "home-screen";
    this.container.classList.add("screen", "home-screen");

    this.hero.classList.add("home-hero");
    this.title.classList.add("home-title");
    this.titleTic.classList.add("title-x");
    this.titleTic.textContent = "Tic ";
    this.titleTac.textContent = "Tac ";
    this.titleToe.classList.add("title-o");
    this.titleToe.textContent = "Toe";
    this.tagline.classList.add("home-tagline");
    this.tagline.textContent = TEXT.TAGLINE;
    this.howToButton.type = "button";
    this.howToButton.classList.add("btn", "btn-ghost", "how-to-button");
    this.howToButton.textContent = TEXT.HOW_TO_PLAY;

    this.howToPanel.classList.add("how-to-panel");
    this.howToTitle.classList.add("how-to-title");
    this.howToTitle.textContent = TEXT.HOW_TO_PLAY;

    this.card.classList.add("home-card");
    this.tabs.classList.add("tabs");
    this.tabs.setAttribute("role", "tablist");
    this.tabButtons.forEach((button, index) => {
      button.type = "button";
      button.classList.add("tab");
      button.setAttribute("role", "tab");
      button.dataset.mode = MODES[index];
      button.textContent = TAB_LABELS[MODES[index]];
    });

    this.form.classList.add("key-form");
    this.form.noValidate = true;
    this.formTitle.classList.add("form-title");
    this.formDescription.classList.add("form-description");
    this.label.classList.add("form-label");
    this.label.htmlFor = "room-key-input";
    this.inputRow.classList.add("input-row");
    this.input.id = "room-key-input";
    this.input.classList.add("key-input");
    this.input.type = "text";
    this.input.maxLength = ROOM_KEY_MAX;
    this.input.size = 1;
    this.input.autocomplete = "off";
    this.input.spellcheck = false;
    this.input.setAttribute("autocapitalize", "characters");
    this.input.setAttribute("aria-describedby", "room-key-error");
    this.generateButton.type = "button";
    this.generateButton.classList.add("btn", "btn-secondary");
    this.errorText.id = "room-key-error";
    this.errorText.classList.add("form-error");
    this.errorText.setAttribute("role", "alert");
    this.submitButton.type = "submit";
    this.submitButton.classList.add("btn", "btn-primary", "btn-block");
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.container.append(this.hero);

    this.hero.append(this.title);
    this.title.append(this.titleTic);
    this.title.append(this.titleTac);
    this.title.append(this.titleToe);

    this.hero.append(this.tagline);
    this.hero.append(this.howToButton);

    this.hero.append(this.howToPanel);
    this.howToPanel.append(this.howToTitle);
    this.howToPlay.render(this.howToPanel);

    this.container.append(this.card);

    this.card.append(this.tabs);
    this.tabButtons.forEach((button) => this.tabs.append(button));

    this.card.append(this.form);
    this.form.append(this.formTitle);
    this.form.append(this.formDescription);
    this.form.append(this.label);

    this.form.append(this.inputRow);
    this.inputRow.append(this.input);
    this.inputRow.append(this.generateButton);

    this.form.append(this.errorText);
    this.form.append(this.submitButton);
  }

  // Step 4: Add event listeners
  bindEvents() {
    this.tabButtons.forEach((button) => {
      button.addEventListener("click", () => this.showMode(button.dataset.mode));
    });
    this.howToButton.addEventListener("click", () => this.props.onHowToPlay());
    this.generateButton.addEventListener("click", () => {
      this.input.value = RoomKey.generate();
      this.showError("");
    });
    this.input.addEventListener("input", () => {
      this.input.value = this.input.value.toUpperCase();
      this.showError("");
    });
    this.form.addEventListener("submit", (event) => this.handleSubmit(event));
  }

  // Switches the card between Create, Join and Watch (one form, different text).
  showMode(mode) {
    const text = FORM_TEXT[mode];
    this.mode = mode;
    this.tabButtons.forEach((button) => {
      const isSelected = button.dataset.mode === mode;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-selected", String(isSelected));
    });
    this.card.dataset.mode = mode;
    this.formTitle.textContent = text.title;
    this.formDescription.textContent = text.description;
    this.label.textContent = text.label;
    this.input.placeholder = text.placeholder;
    this.generateButton.hidden = !text.allowGenerate;
    this.generateButton.textContent = text.generate || "";
    this.submitButton.textContent = text.submit;
    this.input.value = "";
    this.showError("");
  }

  async handleSubmit(event) {
    event.preventDefault();
    let key = RoomKey.normalize(this.input.value);
    if (key === "" && FORM_TEXT[this.mode].optional) {
      key = RoomKey.generate();
    }
    const error = RoomKey.validate(key);
    if (error) {
      this.showError(error);
      return;
    }
    this.setBusy(true);
    try {
      await this.props.onSubmit(this.mode, key);
      this.input.value = "";
    } catch (submitError) {
      this.showError(submitError.message);
    } finally {
      this.setBusy(false);
    }
  }

  showError(message) {
    this.errorText.textContent = message;
    this.input.classList.toggle("has-error", message !== "");
    this.input.setAttribute("aria-invalid", String(message !== ""));
  }

  setBusy(isBusy) {
    this.submitButton.disabled = isBusy;
    this.submitButton.textContent = isBusy ? TEXT.LOADING : FORM_TEXT[this.mode].submit;
  }
}
