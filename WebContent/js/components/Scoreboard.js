import { MARKS, OUTCOME, PHASES, ROLES } from "../config/game.js?v=20261215b";
import { TEXT } from "../config/text.js?v=20261215b";
import { GameRules } from "../game/GameRules.js?v=20261215b";
import { PlayerCard } from "./PlayerCard.js?v=20261215b";
import { UIComponent } from "./UIComponent.js?v=20261215b";

export class Scoreboard extends UIComponent {
  initializeElements() {
    this.container = document.createElement("div");
    this.cardX = new PlayerCard({ mark: MARKS.X, showScore: true });
    this.drawsBox = document.createElement("div");
    this.drawsValue = document.createElement("span");
    this.drawsLabel = document.createElement("span");
    this.cardO = new PlayerCard({ mark: MARKS.O, showScore: true });
  }

  setAttributes() {
    this.container.classList.add("scoreboard");
    this.container.classList.toggle("is-compact", Boolean(this.props.isCompact));
    this.container.setAttribute("aria-label", "Scoreboard");
    this.drawsBox.classList.add("draws-box");
    this.drawsValue.classList.add("draws-value");
    this.drawsValue.textContent = "0";
    this.drawsLabel.classList.add("draws-label");
    this.drawsLabel.textContent = TEXT.DRAWS;
  }

  appendElements() {
    this.cardX.render(this.container);

    this.container.append(this.drawsBox);
    this.drawsBox.append(this.drawsValue);
    this.drawsBox.append(this.drawsLabel);

    this.cardO.render(this.container);
  }

  update(state) {
    const { score, cells, outcome, phase } = state;
    const turnMark = GameRules.getNextMark(cells);
    const isPlaying = phase === PHASES.PLAYING && outcome.status === OUTCOME.PLAYING;
    [this.cardX, this.cardO].forEach((card) => {
      const { mark } = card.props;
      card.update({
        name: Scoreboard.getPlayerName(state, mark),
        detail: TEXT.PLAYS(mark),
        score: score[mark],
        isActive: !this.props.isCompact && isPlaying && turnMark === mark,
      });
    });
    this.drawsValue.textContent = String(score.draws);
  }

  static getPlayerName(state, mark) {
    if (state.role === ROLES.SPECTATOR) {
      return mark === MARKS.X ? TEXT.PLAYER_ONE : TEXT.PLAYER_TWO;
    }
    if (mark !== state.myMark) {
      return TEXT.OPPONENT;
    }
    return state.playerName ? `${TEXT.YOU} (${state.playerName})` : TEXT.YOU;
  }
}
