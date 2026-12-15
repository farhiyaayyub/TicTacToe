import { TOAST_MS } from "../config/game.js?v=20261215e";
import { UIComponent } from "./UIComponent.js?v=20261215e";

export class Toast extends UIComponent {
  initializeElements() {
    this.hideTimer = null;
    this.container = document.createElement("div");
    this.message = document.createElement("span");
  }

  setAttributes() {
    this.container.classList.add("toast");
    this.container.setAttribute("role", "status");
    this.container.setAttribute("aria-live", "polite");
  }

  appendElements() {
    this.container.append(this.message);
  }

  showMessage(text, type = "info") {
    this.message.textContent = text;
    this.container.classList.toggle("is-error", type === "error");
    this.container.classList.add("is-visible");
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      this.container.classList.remove("is-visible");
    }, TOAST_MS);
  }
}
