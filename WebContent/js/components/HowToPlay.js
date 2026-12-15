import { HOW_TO_PLAY_STEPS } from "../config/text.js?v=20261215c";
import { UIComponent } from "./UIComponent.js?v=20261215c";

export class HowToPlay extends UIComponent {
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
