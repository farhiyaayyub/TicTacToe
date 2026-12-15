import { REPLAY_STEP_MS } from "../config/game.js?v=20261215d";
import { TEXT } from "../config/text.js?v=20261215d";
import { GameRules } from "../game/GameRules.js?v=20261215d";
import { Board } from "./Board.js?v=20261215d";
import { UIComponent, createButton } from "./UIComponent.js?v=20261215d";

export class ReplayBoard extends UIComponent {
  initializeElements() {
    this.moves = [];
    this.step = 0;
    this.timer = null;
    this.container = document.createElement("div");
    this.board = new Board({ isReadOnly: true });
    this.controls = document.createElement("div");
    this.statusText = document.createElement("p");
    this.replayButton = createButton(TEXT.REPLAY, ["btn-primary", "btn-small"]);
  }

  setAttributes() {
    this.container.classList.add("replay");
    this.controls.classList.add("replay-controls");
    this.statusText.classList.add("replay-status");
    this.statusText.setAttribute("aria-live", "polite");
  }

  appendElements() {
    this.board.render(this.container);
    this.container.append(this.controls);
    this.controls.append(this.statusText);
    this.controls.append(this.replayButton);
  }

  bindEvents() {
    this.replayButton.addEventListener("click", () => this.play());
  }

  load(moves) {
    this.moves = moves;
    this.play();
  }

  play() {
    this.stop();
    this.step = 0;
    this.draw();
    this.statusText.textContent = TEXT.REPLAY_START;
    this.timer = setInterval(() => this.nextStep(), REPLAY_STEP_MS);
  }

  nextStep() {
    this.step += 1;
    this.draw();
    if (this.step >= this.moves.length) {
      this.stop();
      this.statusText.textContent = TEXT.REPLAY_DONE(this.moves.length);
      return;
    }
    this.statusText.textContent = TEXT.REPLAY_STEP(this.step, this.moves.length);
  }

  draw() {
    const cells = GameRules.createEmptyBoard();
    this.moves.slice(0, this.step).forEach((move) => {
      if (move.location >= 0 && move.location < cells.length) {
        cells[move.location] = move.symbol;
      }
    });
    this.board.update({ cells, winningLine: GameRules.getOutcome(cells).line });
    if (this.props.onStep) {
      this.props.onStep(this.step);
    }
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
}
