import { HomeHero } from "../components/HomeHero.js";
import { RoomForm } from "../components/RoomForm.js";
import { UIComponent } from "../components/UIComponent.js";

export class HomePage extends UIComponent {
  initializeElements() {
    this.container = document.createElement("section");
    this.hero = new HomeHero({
      onHowToPlay: () => this.props.onHowToPlay(),
      onHistory: () => this.props.onHistory(),
    });
    this.roomForm = new RoomForm({ onSubmit: (mode, key) => this.props.onSubmit(mode, key) });
  }

  setAttributes() {
    this.container.id = "home-screen";
    this.container.classList.add("screen", "home-screen");
  }

  appendElements() {
    this.hero.render(this.container);
    this.roomForm.render(this.container);
  }
}
