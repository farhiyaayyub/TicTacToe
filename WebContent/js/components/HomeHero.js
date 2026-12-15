import { TEXT } from "../config/text.js?v=20261215a";
import { HowToPlay } from "./HowToPlay.js?v=20261215a";
import { UIComponent, createButton } from "./UIComponent.js?v=20261215a";

export class HomeHero extends UIComponent {
  initializeElements() {
    this.container = document.createElement("div");
    this.title = document.createElement("h1");
    this.titleTic = document.createElement("span");
    this.titleTac = document.createElement("span");
    this.titleToe = document.createElement("span");
    this.tagline = document.createElement("p");
    this.links = document.createElement("div");
    this.howToButton = createButton(TEXT.HOW_TO_PLAY, ["btn-ghost", "how-to-button"]);
    this.historyButton = createButton(TEXT.HISTORY, ["btn-ghost", "history-button"]);
    this.howToPanel = document.createElement("div");
    this.howToTitle = document.createElement("h2");
    this.howToPlay = new HowToPlay();
  }

  setAttributes() {
    this.container.classList.add("home-hero");
    this.title.classList.add("home-title");
    this.titleTic.classList.add("title-x");
    this.titleTic.textContent = "Tic ";
    this.titleTac.textContent = "Tac ";
    this.titleToe.classList.add("title-o");
    this.titleToe.textContent = "Toe";
    this.tagline.classList.add("home-tagline");
    this.tagline.textContent = TEXT.TAGLINE;
    this.links.classList.add("home-links");
    this.howToPanel.classList.add("how-to-panel");
    this.howToTitle.classList.add("how-to-title");
    this.howToTitle.textContent = TEXT.HOW_TO_PLAY;
  }

  appendElements() {
    this.container.append(this.title);
    this.title.append(this.titleTic);
    this.title.append(this.titleTac);
    this.title.append(this.titleToe);

    this.container.append(this.tagline);
    this.container.append(this.links);
    this.links.append(this.howToButton);
    this.links.append(this.historyButton);

    this.container.append(this.howToPanel);
    this.howToPanel.append(this.howToTitle);
    this.howToPlay.render(this.howToPanel);
  }

  bindEvents() {
    this.howToButton.addEventListener("click", () => this.props.onHowToPlay());
    this.historyButton.addEventListener("click", () => this.props.onHistory());
  }
}
