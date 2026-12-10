# Tic Tac Toe (Chalkboard)

Two-player online Tic-Tac-Toe in HTML5, CSS and JavaScript. Players stay in sync through the
game servlets (`createGame`, `move`, `reset`, `check`, `board`) running on Payara 5, in the same
browser or in different browsers (for example Chrome, Edge and Firefox).

## Run it

1. Deploy **`TicTacToeServer 3.war`** (the game servlets and this web app) on Payara 5 with
   Java 8. Any context root works, for example `tictactoe` or `TicTacToeServer_3`.
2. Open `http://localhost:8080/<context root>/` in **two windows or two browsers**, or on a phone
   on the same Wi-Fi using the PC's IP address instead of `localhost`. Use the same URL for
   every player.

To test with VS Code Live Server while Payara is running, set
`SERVER_ROOT_OVERRIDE = "http://localhost:8080/tictactoe/"` in `js/utils/config.js`. Set it back to
`""` before deploying.

## How to play

1. **Create**: press *Create room*. Leave the code empty for a random code (made from a UUID)
   or type your own. You are Player 1 (X) and go first.
2. **Share**: send the room code to your friend. They press *Join* and type it (Player 2, O).
3. **Lobby**: both wait in the lobby until the two players are in, then the game starts.
4. **Play**: take turns. Three in a row (across, down or diagonal) wins. A full board is a draw.
5. **Next**: *Play again* starts the next round with the same opponent. Scores add up.
   *Restart* clears the board mid-round. *Leave* ends the game for both.
6. **Watch**: anyone can press *Watch* and type the code to see the game live (spectator).

## Disconnect and reconnect

- **Refresh**: the player goes straight back to the same game (room, mark, board and score).
- **Closed tab**: the game is not ended. Open the page again in the **same browser** and *Join*
  with the same room code to get the same seat (X or O) back.
- **Opponent disconnected**: about 6 seconds after a player's tab closes or loses connection, the
  other player sees *Opponent disconnected* with a **2-minute countdown**. If the player comes
  back, the game goes on. If not, the remaining player chooses *Keep waiting* or *Leave*.
- **Leave** is the only way to end the game on purpose: the room is deleted and cannot be
  rejoined.

How it works: the game is saved in the browser (`sessionStorage` for a refresh, `localStorage`
for a closed tab). Every second each player also sends a heartbeat by changing a small game on
the server (`ROOM-HBX` / `ROOM-HBO`); when it stops changing, the opponent is away.

## Project structure

```
WebContent/
├── index.html                 page shell: <div id="app">, css/main.css, main.js
├── css/
│   ├── main.css               entry point: @imports the files below in cascade order
│   ├── base/                  variables (design tokens), fonts, reset, utilities, animations
│   ├── layout/app.css         wooden frame, chalkboard, .screen wrapper
│   ├── components/            one file per UI component (same names as the JS classes):
│   │                          buttons, forms, tabs, spinner, player-card, scoreboard,
│   │                          how-to-play, board, modal, toast
│   └── pages/                 one file per page (same as js/pages/): home, lobby, game
├── fonts/  images/  favicon.svg
├── WEB-INF/web.xml            servlet mappings + welcome page (index.html)
└── js/
    ├── main.js                App: builds the pages, picks the page and pop-up to show
    ├── utils/
    │   ├── config.js          all constants and all on-screen text
    │   └── helpers.js         UIComponent (base class) + shared UI: PlayerCard, Scoreboard,
    │                          HowToPlay, Modal, Toast
    ├── pages/                 one class per page, each extends UIComponent
    │   ├── HomePage.js        landing page: title, How to Play, Create / Join / Watch
    │   ├── LobbyPage.js       waiting room with room code and player slots
    │   └── GamePage.js        room code, scoreboard, turn indicator, Board, Restart / Leave
    └── game/
        ├── GameRules.js       GameRules (win, draw, turn) + RoomKey (UUID code, round keys)
        ├── GameController.js  game flow + state + sync (create/join/watch/leave, play again,
        │                      restart, scores, polling the server every second,
        │                      reconnect, heartbeat and disconnect countdown)
        ├── SessionStore.js    saves the game in the browser so a player can come back
        └── ApiService.js      one method per servlet (createGame, move, reset, check, board)
```

Every page and component extends `UIComponent` from `js/utils/helpers.js`:

```js
class UIComponent {
    constructor(props) {
        this.props = props;
        this.initializeElements();   // Step 1: document.createElement(...)
        this.setAttributes();        // Step 2: ids, classes, text
        this.appendElements();       // Step 3: build the DOM tree
        this.bindEvents();           // Step 4: event listeners
    }
    render(target) { ... }           // document.getElementById(target).append(...)
}

class LobbyPage extends UIComponent {
    initializeElements() { ... }
    setAttributes() { ... }
    appendElements() { ... }
}
```

No `innerHTML` and no `alert()`. Text goes in with `textContent`, elements are created with
`document.createElement()`, and messages use the `Modal` and `Toast` components.

## Requirement checklist

| Requirement | Where |
|---|---|
| 3x3 grid, X and O, X goes first | `GamePage.js` (Board), `GameRules.getNextMark()` |
| Turns, valid moves only | `GameRules.getMoveError()`; wrong move = shake + toast |
| Win / draw detection | `GameRules.checkWin()`, `checkDraw()`, `getOutcome()` |
| No start until two players (lobby) | `LobbyPage.js`, `GameController.pollLobby()` |
| Two instances in sync | `GameController` polls `board` / `check` every second |
| Create / join with a key, user or auto key (UUID) | `HomePage.js`, `RoomKey.generate()` |
| Room shown in game, turn indicator | `GamePage.js` top bar and turn banner |
| Pop-ups: win, lose, draw, play again, quit, restart | `Modal` in `helpers.js`, `App.openResult()`, `confirmLeave()`, `confirmRestart()` |
| Play again with the same player | `GameController.playAgain()` (new round key `ROOM-R2` ...) |
| Restart / reset mid-round | `GameController.restartRound()` + `handleRoundGone()` |
| Game ends when a player leaves (Leave button) | `leaveGame()`, `endSession()` |
| Player can come back after a refresh or a closed tab | `SessionStore.js`, `resumeSavedSession()`, `rejoinSeat()` |
| Opponent disconnected: 2-minute countdown, keep waiting or leave | `runHeartbeat()`, `checkOpponentHeartbeat()`, `keepWaiting()` |
| Works in different browsers (players and spectator) | Room code is the only key: no cookies or sessions |
| Scoreboard until a player leaves (+3) | `Scoreboard` in `helpers.js`; marks never swap, so scores follow each player |
| Spectator view (+3) | Watch tab, `watchRoom()`, spectator follows rematches and restarts |
| Responsive, no scrolling | Media queries 1024 / 768 / 480 / 360 px inside each CSS file (next to the rules they change), `100dvh` layout |
| How to Play on the landing page | `HowToPlay` panel (desktop) and pop-up (mobile) |
