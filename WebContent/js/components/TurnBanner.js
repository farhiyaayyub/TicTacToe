import { OUTCOME, PHASES, ROLES } from "../config/game.js?v=20261215a";
import { TEXT } from "../config/text.js?v=20261215a";
import { GameRules } from "../game/GameRules.js?v=20261215a";
import { UIComponent } from "./UIComponent.js?v=20261215a";

export class TurnBanner extends UIComponent {
  initializeElements() {
    this.container = document.createElement("div");
    this.title = document.createElement("p");
    this.hint = document.createElement("p");
  }

  setAttributes() {
    this.container.classList.add("turn-banner");
    this.container.setAttribute("aria-live", "polite");
    this.title.classList.add("turn-title");
    this.hint.classList.add("turn-hint");
  }

  appendElements() {
    this.container.append(this.title);
    this.container.append(this.hint);
  }

  update(state) {
    const { title, hint, tone } = TurnBanner.getTurnInfo(state);
    this.title.textContent = title;
    this.hint.textContent = hint;
    this.container.className = `turn-banner tone-${tone}`;
  }

  static getTurnInfo(state) {
    const { cells, outcome, role, myMark, phase } = state;
    if (phase !== PHASES.PLAYING || outcome.status !== OUTCOME.PLAYING) {
      return { title: TEXT.TURN_OVER, hint: TEXT.TURN_OVER_HINT, tone: "neutral" };
    }
    const turnMark = GameRules.getNextMark(cells);
    const tone = turnMark.toLowerCase();
    if (role === ROLES.SPECTATOR) {
      return { title: TEXT.TURN_SPECTATOR(turnMark), hint: TEXT.TURN_SPECTATOR_HINT, tone };
    }
    if (turnMark === myMark) {
      return { title: TEXT.TURN_YOURS, hint: TEXT.TURN_YOURS_HINT(myMark), tone };
    }
    return { title: TEXT.TURN_THEIRS, hint: TEXT.TURN_THEIRS_HINT, tone: `${tone} is-waiting` };
  }
}
