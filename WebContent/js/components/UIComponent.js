export class UIComponent {
  constructor(props = {}) {
    this.props = props;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
    this.bindEvents();
  }

  initializeElements() {}

  setAttributes() {}

  appendElements() {}

  bindEvents() {}

  show(isVisible) {
    this.container.hidden = !isVisible;
  }

  render(target) {
    const parent = typeof target === "string" ? document.getElementById(target) : target;
    if (parent) {
      parent.append(this.container);
    } else {
      console.error("Target element not found");
    }
  }
}

export function createButton(label, classes = []) {
  const button = document.createElement("button");
  button.type = "button";
  button.classList.add("btn", ...classes);
  button.textContent = label;
  return button;
}
