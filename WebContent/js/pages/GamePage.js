import { OUTCOME, PHASES, ROLES } from "../config/game.js";
import { Board } from "../components/Board.js";
import { GameActions } from "../components/GameActions.js";
import { Scoreboard } from "../components/Scoreboard.js";
import { TopBar } from "../components/TopBar.js";
import { TurnBanner } from "../components/TurnBanner.js";
import { UIComponent } from "../components/UIComponent.js";
import { GameRules } from "../game/GameRules.js";

export class GamePage extends UIComponent {
  initializeElements() {
    this.container = document.createElement("section");
    this.topBar = new TopBar({ onCopy: (code) => this.props.onCopy(code) });
    this.scoreboard = new Scoreboard();
    this.turnBanner = new TurnBanner();
    this.board = new Board({ onCellClick: (index) => this.props.onCellClick(index) });
    this.actions = new GameActions({
      onRestart: () => this.props.onRestart(),
      onLeave: () => this.props.onLeave(),
    });
  }

  setAttributes() {
    this.container.id = "game-screen";
    this.container.classList.add("screen", "game-screen");
  }

  appendElements() {
    this.topBar.render(this.container);
    this.scoreboard.render(this.container);
    this.turnBanner.render(this.container);
    this.board.render(this.container);
    this.actions.render(this.container);
  }

  update(state) {
    this.topBar.update(state);
    this.scoreboard.update(state);
    this.turnBanner.update(state);
    this.board.update(GamePage.getBoardView(state));
    this.actions.update(state);
  }

  static getBoardView(state) {
    const { cells, outcome, role, phase, myMark } = state;
    const isMyTurn =
      role === ROLES.PLAYER &&
      phase === PHASES.PLAYING &&
      outcome.status === OUTCOME.PLAYING &&
      GameRules.getNextMark(cells) === myMark;
    return { cells, winningLine: outcome.line, isMyTurn, previewMark: myMark || "" };
  }

  shake(index) {
    this.board.shake(index);
  }
}
