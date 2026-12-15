import { HomeHero } from "../components/HomeHero.js?v=20261215a";
import { RoomForm } from "../components/RoomForm.js?v=20261215a";
import { UIComponent } from "../components/UIComponent.js?v=20261215a";

export class HomePage extends UIComponent {
  initializeElements() {
    this.container = document.createElement("section");
    this.hero = new HomeHero({
      onHowToPlay: () => this.props.onHowToPlay(),
      onHistory: () => this.props.onHistory(),
    });
    this.roomForm = new RoomForm({ onSubmit: (mode, key, name) => this.props.onSubmit(mode, key, name) });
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
