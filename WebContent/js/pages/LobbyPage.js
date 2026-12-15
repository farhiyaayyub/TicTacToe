import { MARKS } from "../config/game.js?v=20261215a";
import { TEXT } from "../config/text.js?v=20261215a";
import { PlayerCard } from "../components/PlayerCard.js?v=20261215a";
import { UIComponent, createButton } from "../components/UIComponent.js?v=20261215a";

export class LobbyPage extends UIComponent {
  initializeElements() {
    this.container = document.createElement("section");
    this.card = document.createElement("div");
    this.title = document.createElement("h2");
    this.shareText = document.createElement("p");
    this.codeRow = document.createElement("div");
    this.codeText = document.createElement("strong");
    this.copyButton = createButton(TEXT.COPY, ["btn-secondary", "btn-small"]);
    this.players = document.createElement("div");
    this.slotX = new PlayerCard({ mark: MARKS.X, showScore: false });
    this.versus = document.createElement("span");
    this.slotO = new PlayerCard({ mark: MARKS.O, showScore: false });
    this.statusRow = document.createElement("div");
    this.spinner = document.createElement("span");
    this.statusText = document.createElement("p");
    this.cancelButton = createButton(TEXT.LOBBY_CANCEL, ["btn-ghost"]);
  }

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
    this.players.classList.add("lobby-players");
    this.versus.classList.add("lobby-versus");
    this.versus.textContent = TEXT.VERSUS;
    this.statusRow.classList.add("lobby-status");
    this.statusRow.setAttribute("aria-live", "polite");
    this.spinner.classList.add("spinner", "spinner-small");
    this.spinner.setAttribute("aria-hidden", "true");
  }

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

  bindEvents() {
    this.copyButton.addEventListener("click", () => this.props.onCopy(this.codeText.textContent));
    this.cancelButton.addEventListener("click", () => this.props.onCancel());
  }

  update(state) {
    const { baseKey, myMark, lobbyReady } = state;
    const guestIn = lobbyReady || myMark === MARKS.O;
    this.codeText.textContent = baseKey;
    this.shareText.hidden = myMark === MARKS.O;
    this.slotX.update(LobbyPage.getSlot(state, MARKS.X, true));
    this.slotO.update(LobbyPage.getSlot(state, MARKS.O, guestIn));
    this.statusText.textContent = lobbyReady ? TEXT.LOBBY_READY : TEXT.LOBBY_HINT;
    this.spinner.hidden = lobbyReady;
    this.card.classList.toggle("is-ready", lobbyReady);
  }

  static getSlot(state, mark, isReady) {
    const label = mark === MARKS.X ? TEXT.PLAYER_ONE : TEXT.PLAYER_TWO;
    const you = mark === state.myMark ? ` (${state.playerName || TEXT.YOU})` : "";
    return {
      name: `${label}${you}`,
      detail: isReady ? TEXT.LOBBY_JOINED : TEXT.LOBBY_WAITING,
      isReady,
    };
  }
}
