# Tic Tac Toe (Chalkboard)

Two-player online Tic-Tac-Toe in HTML5, CSS and JavaScript. Two browser windows stay in sync
through the instructor's servlets (`createGame`, `move`, `reset`, `check`, `board`) running on
Payara 5.

## What is in `TicTacToeServer 3.war`

This is the only file to deploy and submit. It is not stored in this repository (it is a build
output), so it is submitted separately. It has:

| Part | From |
|---|---|
| `WEB-INF/classes/com/tic/tac/toe/server/*` (servlets), `WEB-INF/lib/*.jar` | the instructor's `TicTacToeServer 3.war` |
| `index.html`, `css/`, `js/`, `fonts/`, `images/`, `favicon.svg` | this project's `WebContent/` |
| `WEB-INF/web.xml` | this project's `WebContent/WEB-INF/web.xml`: the instructor's servlet mappings, with `index.html` as the start page |

The `WebContent/` folder alone has no servlets, so it does not run on Payara by itself.

## Run it

**Eclipse:**

1. **File > Import > Web > WAR file**, choose `TicTacToeServer 3.war`, set the project name to
   **`tictactoe`** and the target runtime to Payara 5.
2. Right-click the project > **Run As > Run on Server**.
3. Open `http://localhost:8080/tictactoe/` in **two windows**, or on a phone on the same Wi-Fi
   using the PC's IP address instead of `localhost`.

**Or from the command line** (in the Payara `bin` folder):

```
asadmin start-domain domain1
asadmin deploy --force=true --contextroot tictactoe --name tictactoe "path\to\TicTacToeServer 3.war"
```

Use the context root `tictactoe`. If you do not set it, the URL becomes `/TicTacToeServer 3/`,
with a space in it.

## Change the game and rebuild the WAR

1. Edit the files in the imported Eclipse project (`index.html`, `css/`, `js/`).
2. Right-click the project > **Export > WAR file** and save it as `TicTacToeServer 3.war`.

To test with VS Code Live Server while Payara is running, set
`SERVER_ROOT_OVERRIDE = "http://localhost:8080/tictactoe/"` in `js/utils/config.js`. Set it back to
`""` before you export the WAR.

## How to play

1. **Create**: press *Create room*. Leave the code empty for a random code (made from a UUID)
   or type your own. You are Player 1 (X) and go first.
2. **Share**: send the room code to your friend. They press *Join* and type it (Player 2, O).
3. **Lobby**: both wait in the lobby until the two players are in, then the game starts.
4. **Play**: take turns. Three in a row (across, down or diagonal) wins. A full board is a draw.
5. **Next**: *Play again* starts the next round with the same opponent. Scores add up.
   *Restart* clears the board mid-round. *Leave* (or closing the tab) ends the game for both.
6. **Watch**: anyone can press *Watch* and type the code to see the game live (spectator).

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
        │                      restart, scores, polling the server every second)
        └── ApiService.js      one method per servlet (createGame, move, reset, check, board)
```

Every page and component extends `UIComponent` from `js/utils/helpers.js`, the class pattern
from the class sample:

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
| Game ends when a player exits (button or tab close) | `leaveGame()`, `pagehide`, `endSession()` |
| Scoreboard until a player leaves (+3) | `Scoreboard` in `helpers.js`; marks never swap, so scores follow each player |
| Spectator view (+3) | Watch tab, `watchRoom()`, spectator follows rematches and restarts |
| Responsive, no scrolling | Media queries 1024 / 768 / 480 / 360 px inside each CSS file (next to the rules they change), `100dvh` layout |
| How to Play on the landing page | `HowToPlay` panel (desktop) and pop-up (mobile) |
