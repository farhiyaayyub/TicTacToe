/* =====================================================================
 GamePage.js - the game screen

 GamePage: top bar (room code, round), scoreboard, turn indicator,
   the board, and the Restart / Leave buttons.
 Board: the 3x3 grid of buttons. Draws X and O as SVG, highlights the
   winning line and shakes a square on an invalid move.
 ===================================================================== */

import { CELL_COUNT, EMPTY, MARKS, OUTCOME, PHASES, ROLES, TEXT } from "../utils/config.js";
import { GameRules } from "../game/GameRules.js";
import { Scoreboard, UIComponent } from "../utils/helpers.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// Game page: room code, scoreboard, turn indicator, board, Restart / Leave.
// props = { onCellClick(index), onCopy(code), onRestart(), onLeave() }
export class GamePage extends UIComponent {
  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("section");
    this.topBar = document.createElement("header");
    this.brand = document.createElement("span");
    this.roomChip = document.createElement("div");
    this.roomLabel = document.createElement("span");
    this.roomCode = document.createElement("strong");
    this.copyButton = document.createElement("button");
    this.roundTag = document.createElement("span");

    this.scoreboard = new Scoreboard();
    this.turnBanner = document.createElement("div");
    this.turnTitle = document.createElement("p");
    this.turnHint = document.createElement("p");
    this.board = new Board({ onCellClick: (index) => this.props.onCellClick(index) });
    this.actionBar = document.createElement("div");
    this.restartButton = document.createElement("button");
    this.leaveButton = document.createElement("button");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "game-screen";
    this.container.classList.add("screen", "game-screen");

    this.topBar.classList.add("top-bar");
    this.brand.classList.add("brand");
    this.brand.textContent = TEXT.APP_TITLE;
    this.roomChip.classList.add("room-chip");
    this.roomLabel.classList.add("room-chip-label");
    this.roomLabel.textContent = TEXT.ROOM;
    this.roomCode.classList.add("room-chip-code");
    this.copyButton.type = "button";
    this.copyButton.classList.add("btn", "btn-secondary", "btn-small");
    this.copyButton.textContent = TEXT.COPY;
    this.roundTag.classList.add("round-tag");

    this.turnBanner.classList.add("turn-banner");
    this.turnBanner.setAttribute("aria-live", "polite");
    this.turnTitle.classList.add("turn-title");
    this.turnHint.classList.add("turn-hint");

    this.actionBar.classList.add("game-actions");
    this.restartButton.type = "button";
    this.restartButton.classList.add("btn", "btn-secondary");
    this.restartButton.textContent = TEXT.RESTART;
    this.leaveButton.type = "button";
    this.leaveButton.classList.add("btn", "btn-danger");
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.container.append(this.topBar);
    this.topBar.append(this.brand);

    this.topBar.append(this.roomChip);
    this.roomChip.append(this.roomLabel);
    this.roomChip.append(this.roomCode);
    this.roomChip.append(this.copyButton);

    this.topBar.append(this.roundTag);

    this.scoreboard.render(this.container);

    this.container.append(this.turnBanner);
    this.turnBanner.append(this.turnTitle);
    this.turnBanner.append(this.turnHint);

    this.board.render(this.container);

    this.container.append(this.actionBar);
    this.actionBar.append(this.restartButton);
    this.actionBar.append(this.leaveButton);
  }

  // Step 4: Add event listeners
  bindEvents() {
    this.copyButton.addEventListener("click", () => this.props.onCopy(this.roomCode.textContent));
    this.restartButton.addEventListener("click", () => this.props.onRestart());
    this.leaveButton.addEventListener("click", () => this.props.onLeave());
  }

  update(state) {
    const isSpectator = state.role === ROLES.SPECTATOR;
    this.roomCode.textContent = state.baseKey;
    this.copyButton.hidden = isSpectator;
    this.roundTag.textContent = this.getRoundText(state, isSpectator);
    this.restartButton.hidden = isSpectator;
    this.restartButton.disabled = state.phase !== PHASES.PLAYING;
    this.leaveButton.textContent = isSpectator ? TEXT.STOP_WATCHING : TEXT.LEAVE;
    this.updateTurnBanner(state);
    this.scoreboard.update(state);
    this.board.update(state);
  }

  getRoundText(state, isSpectator) {
    const round = `${TEXT.ROUND} ${state.round}`;
    return isSpectator ? `${TEXT.SPECTATING} · ${round}` : round;
  }

  // Big "Your turn" / "Opponent's turn" indicator, colored with the mark that moves next.
  updateTurnBanner(state) {
    const { title, hint, tone } = this.getTurnInfo(state);
    this.turnTitle.textContent = title;
    this.turnHint.textContent = hint;
    this.turnBanner.className = `turn-banner tone-${tone}`;
  }

  getTurnInfo(state) {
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

// The 3x3 board: 9 buttons, X and O drawn with SVG. Only used by the game page.
// props = { onCellClick(index) }
class Board extends UIComponent {
  constructor(props) {
    super(props);
    this.shownCells = new Array(CELL_COUNT).fill(EMPTY);
  }

  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("div");
    this.grid = document.createElement("div");
    this.cells = Array.from({ length: CELL_COUNT }, () => document.createElement("button"));
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.classList.add("board-wrap");
    this.grid.classList.add("board");
    this.grid.setAttribute("role", "group");
    this.grid.setAttribute("aria-label", "Tic Tac Toe board");
    this.cells.forEach((cell, index) => {
      cell.type = "button";
      cell.classList.add("cell", "is-empty");
      cell.dataset.index = String(index);
      cell.setAttribute("aria-label", this.getCellLabel(index, EMPTY));
    });
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.container.append(this.grid);
    this.cells.forEach((cell) => this.grid.append(cell));
  }

  // Step 4: Add event listeners
  bindEvents() {
    this.cells.forEach((cell, index) => {
      cell.addEventListener("click", () => this.props.onCellClick(index));
      cell.addEventListener("animationend", () => cell.classList.remove("is-shaking"));
    });
  }

  getCellLabel(index, value) {
    const { x, y } = GameRules.toCoordinates(index);
    return `Row ${y + 1}, column ${x + 1}: ${value || "empty"}`;
  }

  update(state) {
    const { cells, outcome, role, phase, myMark } = state;
    const isMyTurn =
      role === ROLES.PLAYER &&
      phase === PHASES.PLAYING &&
      outcome.status === OUTCOME.PLAYING &&
      GameRules.getNextMark(cells) === myMark;
    this.grid.classList.toggle("is-my-turn", isMyTurn);
    this.grid.classList.toggle("is-locked", !isMyTurn);
    this.grid.dataset.preview = myMark || "";
    cells.forEach((value, index) => this.updateCell(index, value, outcome.line.includes(index)));
    this.shownCells = [...cells];
  }

  updateCell(index, value, isWinning) {
    const cell = this.cells[index];
    if (value !== this.shownCells[index]) {
      cell.replaceChildren();
      if (value !== EMPTY) {
        cell.append(this.createMark(value));
      }
      cell.setAttribute("aria-label", this.getCellLabel(index, value));
    }
    cell.classList.toggle("is-empty", value === EMPTY);
    cell.classList.toggle("is-x", value === MARKS.X);
    cell.classList.toggle("is-o", value === MARKS.O);
    cell.classList.toggle("is-winning", isWinning);
  }

  // X = two crossing lines, O = a circle. CSS animates them as if drawn with chalk.
  createMark(mark) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("mark", `mark-${mark.toLowerCase()}`);
    if (mark === MARKS.X) {
      svg.append(this.createSvgLine(20, 20, 80, 80), this.createSvgLine(80, 20, 20, 80));
    } else {
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "50");
      circle.setAttribute("cy", "50");
      circle.setAttribute("r", "31");
      circle.setAttribute("pathLength", "100");
      svg.append(circle);
    }
    return svg;
  }

  createSvgLine(x1, y1, x2, y2) {
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    line.setAttribute("pathLength", "100");
    return line;
  }

  // Invalid move feedback: the square shakes.
  shake(index) {
    const cell = this.cells[index];
    cell.classList.remove("is-shaking");
    void cell.offsetWidth; // restart the animation
    cell.classList.add("is-shaking");
  }
}
