/* =====================================================================
 LobbyPage.js - the waiting room

 Shows the room code (with a Copy button), the two player slots and a
 status line. The game starts by itself once both players are in.
 Spectators wait here until the game in the room has started.
 ===================================================================== */

import { MARKS, ROLES, TEXT } from "../utils/config.js";
import { PlayerCard, UIComponent } from "../utils/helpers.js";

// Waiting room: room code, the two player slots, and a status line.
// props = { onCopy(code), onCancel() }
export class LobbyPage extends UIComponent {
  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("section");
    this.card = document.createElement("div");
    this.title = document.createElement("h2");
    this.shareText = document.createElement("p");
    this.codeRow = document.createElement("div");
    this.codeText = document.createElement("strong");
    this.copyButton = document.createElement("button");
    this.players = document.createElement("div");
    this.slotX = new PlayerCard({ mark: MARKS.X, showScore: false });
    this.versus = document.createElement("span");
    this.slotO = new PlayerCard({ mark: MARKS.O, showScore: false });
    this.statusRow = document.createElement("div");
    this.spinner = document.createElement("span");
    this.statusText = document.createElement("p");
    this.cancelButton = document.createElement("button");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "lobby-screen";
    this.container.classList.add("screen", "lobby-screen");
    this.card.classList.add("lobby-card");
    this.title.classList.add("lobby-title");
    this.title.textContent = TEXT.LOBBY_TITLE;
    this.shareText.classList.add("lobby-share");
    this.shareText.textContent = TEXT.LOBBY_SHARE;
    this.codeRow.classList.add("room-code-row");
    this.codeText.classList.add("room-code");
    this.copyButton.type = "button";
    this.copyButton.classList.add("btn", "btn-secondary", "btn-small");
    this.copyButton.textContent = TEXT.COPY;
    this.players.classList.add("lobby-players");
    this.versus.classList.add("lobby-versus");
    this.versus.textContent = "VS";
    this.statusRow.classList.add("lobby-status");
    this.statusRow.setAttribute("aria-live", "polite");
    this.spinner.classList.add("spinner", "spinner-small");
    this.spinner.setAttribute("aria-hidden", "true");
    this.cancelButton.type = "button";
    this.cancelButton.classList.add("btn", "btn-ghost");
    this.cancelButton.textContent = TEXT.LOBBY_CANCEL;
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.container.append(this.card);

    this.card.append(this.title);
    this.card.append(this.shareText);

    this.card.append(this.codeRow);
    this.codeRow.append(this.codeText);
    this.codeRow.append(this.copyButton);

    this.card.append(this.players);
    this.slotX.render(this.players);
    this.players.append(this.versus);
    this.slotO.render(this.players);

    this.card.append(this.statusRow);
    this.statusRow.append(this.spinner);
    this.statusRow.append(this.statusText);

    this.card.append(this.cancelButton);
  }

  // Step 4: Add event listeners
  bindEvents() {
    this.copyButton.addEventListener("click", () => this.props.onCopy(this.codeText.textContent));
    this.cancelButton.addEventListener("click", () => this.props.onCancel());
  }

  update(state) {
    const { role, baseKey, myMark, lobbyReady } = state;
    const isSpectator = role === ROLES.SPECTATOR;
    const guestIn = lobbyReady || myMark === MARKS.O;
    this.codeText.textContent = baseKey;
    this.shareText.hidden = isSpectator || myMark === MARKS.O;
    this.copyButton.hidden = isSpectator;
    this.slotX.update(this.getSlot(state, MARKS.X, !isSpectator));
    this.slotO.update(this.getSlot(state, MARKS.O, !isSpectator && guestIn));
    this.statusText.textContent = this.getStatus(isSpectator, lobbyReady);
    this.spinner.hidden = lobbyReady;
    this.card.classList.toggle("is-ready", lobbyReady);
  }

  getSlot(state, mark, isReady) {
    const label = mark === MARKS.X ? TEXT.PLAYER_ONE : TEXT.PLAYER_TWO;
    const you = mark === state.myMark ? ` (${TEXT.YOU})` : "";
    return {
      name: `${label}${you}`,
      detail: isReady ? TEXT.LOBBY_JOINED : TEXT.LOBBY_WAITING,
      isReady,
    };
  }

  getStatus(isSpectator, lobbyReady) {
    if (lobbyReady) {
      return TEXT.LOBBY_READY;
    }
    return isSpectator ? TEXT.LOBBY_SPECTATOR : TEXT.LOBBY_HINT;
  }
}
