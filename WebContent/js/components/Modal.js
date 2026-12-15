import { UIComponent, createButton } from "./UIComponent.js?v=20261215a";

export class Modal extends UIComponent {
  initializeElements() {
    this.dismissible = true;
    this.onDismiss = () => this.close();
    this.container = document.createElement("dialog");
    this.box = document.createElement("div");
    this.badge = document.createElement("div");
    this.title = document.createElement("h2");
    this.message = document.createElement("p");
    this.spinner = document.createElement("div");
    this.content = document.createElement("div");
    this.actions = document.createElement("div");
  }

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

  appendElements() {
    this.container.append(this.box);
    this.box.append(this.badge);
    this.box.append(this.title);
    this.box.append(this.message);
    this.box.append(this.spinner);
    this.box.append(this.content);
    this.box.append(this.actions);
  }

  bindEvents() {
    this.container.addEventListener("cancel", (event) => {
      event.preventDefault();
      if (this.dismissible) {
        this.onDismiss();
      }
    });
  }

  open(options) {
    const { badge = "", tone = "info", title, message = "", content = null, type = "" } = options;
    this.dismissible = Boolean(options.dismissible);
    this.onDismiss = options.onDismiss || (() => this.close());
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

  getType() {
    return this.container.open ? this.container.dataset.modalType : "";
  }

  setButtons(buttons) {
    const elements = buttons.map(({ label, variant = "primary", onClick }) => {
      const button = createButton(label, [`btn-${variant}`]);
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
