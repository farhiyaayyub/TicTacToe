import { ROOM_KEY_LENGTH } from "../config/game.js";
import { FORM_TEXT, TEXT } from "../config/text.js";
import { RoomKey } from "../game/RoomKey.js";
import { createHistoryIcon } from "./icons.js";
import { UIComponent, createButton } from "./UIComponent.js";

const MODES = ["create", "join", "watch"];
const TAB_LABELS = { create: TEXT.TAB_CREATE, join: TEXT.TAB_JOIN, watch: TEXT.TAB_WATCH };

export class RoomForm extends UIComponent {
  constructor(props) {
    super(props);
    this.showMode(MODES[0]);
  }

  initializeElements() {
    this.mode = MODES[0];
    this.container = document.createElement("div");
    this.tabs = document.createElement("div");
    this.tabButtons = MODES.map((mode) => createButton(TAB_LABELS[mode], []));
    this.form = document.createElement("form");
    this.formTitle = document.createElement("h2");
    this.formDescription = document.createElement("p");
    this.keyLabel = document.createElement("label");
    this.inputRow = document.createElement("div");
    this.keyInput = document.createElement("input");
    this.generateButton = createButton(FORM_TEXT.create.generate, ["btn-secondary"]);
    this.errorText = document.createElement("p");
    this.submitButton = document.createElement("button");
    this.historyButton = createButton(TEXT.HISTORY, ["btn-amber", "btn-block", "history-button"]);
  }

  setAttributes() {
    this.container.classList.add("home-card");
    this.tabs.classList.add("tabs");
    this.tabs.setAttribute("role", "tablist");
    this.tabButtons.forEach((button, index) => {
      button.className = "tab";
      button.setAttribute("role", "tab");
      button.dataset.mode = MODES[index];
    });

    this.form.classList.add("key-form");
    this.form.noValidate = true;
    this.formTitle.classList.add("form-title");
    this.formDescription.classList.add("form-description");

    this.keyLabel.classList.add("form-label");
    this.keyLabel.htmlFor = "room-key-input";
    this.inputRow.classList.add("input-row");
    this.keyInput.id = "room-key-input";
    this.keyInput.classList.add("key-input");
    this.keyInput.type = "text";
    this.keyInput.maxLength = ROOM_KEY_LENGTH;
    this.keyInput.size = 1;
    this.keyInput.autocomplete = "off";
    this.keyInput.spellcheck = false;
    this.keyInput.setAttribute("autocapitalize", "characters");
    this.keyInput.setAttribute("aria-describedby", "room-key-error");

    this.errorText.id = "room-key-error";
    this.errorText.classList.add("form-error");
    this.errorText.setAttribute("role", "alert");
    this.submitButton.type = "submit";
    this.submitButton.classList.add("btn", "btn-primary", "btn-block");
    this.historyButton.prepend(createHistoryIcon());
  }

  appendElements() {
    this.container.append(this.tabs);
    this.tabButtons.forEach((button) => this.tabs.append(button));

    this.container.append(this.form);
    this.form.append(this.formTitle);
    this.form.append(this.formDescription);
    this.form.append(this.keyLabel);
    this.form.append(this.inputRow);
    this.inputRow.append(this.keyInput);
    this.inputRow.append(this.generateButton);
    this.form.append(this.errorText);
    this.form.append(this.submitButton);
    this.container.append(this.historyButton);
  }

  bindEvents() {
    this.historyButton.addEventListener("click", () => this.props.onHistory());
    this.tabButtons.forEach((button) => {
      button.addEventListener("click", () => this.showMode(button.dataset.mode));
    });
    this.generateButton.addEventListener("click", () => {
      this.keyInput.value = RoomKey.generate();
      this.showError("");
    });
    this.keyInput.addEventListener("input", () => {
      this.keyInput.value = this.keyInput.value.toUpperCase();
      this.showError("");
    });

    this.form.addEventListener("submit", (event) => this.handleSubmit(event));
  }

  showMode(mode) {
    const text = FORM_TEXT[mode];
    this.mode = mode;
    this.tabButtons.forEach((button) => {
      const isSelected = button.dataset.mode === mode;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-selected", String(isSelected));
    });
    this.container.dataset.mode = mode;
    this.formTitle.textContent = text.title;
    this.formDescription.textContent = text.description;
    this.keyLabel.textContent = text.label;
    this.keyInput.placeholder = text.placeholder;
    this.keyInput.value = "";
    this.generateButton.hidden = !text.allowGenerate;
    this.submitButton.textContent = text.submit;
    this.showError("");
  }

  readForm() {
    const key = RoomKey.normalize(this.keyInput.value);
    const error = RoomKey.validate(key);
    if (error) {
      this.showError(error);
      return null;
    }
    return { key };
  }

  async handleSubmit(event) {
    event.preventDefault();
    const values = this.readForm();
    if (!values) {
      return;
    }
    this.setBusy(true);
    try {
      await this.props.onSubmit(this.mode, values.key);
      this.keyInput.value = "";
    } catch (submitError) {
      this.showError(submitError.message);
    } finally {
      this.setBusy(false);
    }
  }

  showError(message) {
    this.errorText.textContent = message;
    this.keyInput.classList.toggle("has-error", message !== "");
    this.keyInput.setAttribute("aria-invalid", String(message !== ""));
  }

  setBusy(isBusy) {
    this.submitButton.disabled = isBusy;
    this.submitButton.textContent = isBusy ? TEXT.LOADING : FORM_TEXT[this.mode].submit;
  }
}
