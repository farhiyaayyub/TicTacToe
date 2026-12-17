# Tic Tac Toe (Chalkboard)

Two-player online Tic-Tac-Toe in HTML5, CSS and JavaScript. Players stay in sync through the
game servlets (`createGame`, `move`, `reset`, `check`, `board`) running on Payara 5. Every move is
also saved to the Tic Tac Toe Web Service (game history), which runs separately on port 8081.

## Run it

1. Start the Tic Tac Toe Web Service on port 8081 (`http://localhost:8081/api/v1/health` returns
   `{"msg":"OK"}`).
2. Deploy **`TicTacToeServer 3.war`** (the game servlets and this web app) on Payara 5 with
   Java 8. Any context root works, for example `tictactoe` or `TicTacToeServer_3`.
3. Open `http://localhost:8080/<context root>/` in **two windows or two browsers**. Use
   `localhost`, not `127.0.0.1`: the web service only accepts requests from
   `http://localhost:8080` and `http://127.0.0.1:5500`.

To test with VS Code Live Server (`http://127.0.0.1:5500`) while Payara is running, set
`SERVER_ROOT_OVERRIDE = "http://localhost:8080/<context root>/"` in `js/config/server.js`. Set it
back to `""` before building the WAR.

The game still works when the web service is down: moves are not saved and one message is shown.

## How to play

1. **Create**: type your own room code (8 characters, 0-9 and A-F) or press *Generate* to get
   one (the first 8 characters of a UUID). Press *Create room*. You are Player 1 (X) and go first.
   A code that was already used for a saved game is refused, so old game history is never mixed
   with a new game.
2. **Share**: send the room code to your friend. They press *Join* and type the code
   (Player 2, O). No names are needed: the players are saved as "Player 1" and "Player 2".
3. **Lobby**: both wait in the lobby until the two players are in, then the game starts.
4. **Play**: take turns. Three in a row (across, down or diagonal) wins. A full board is a draw.
5. **Next**: *Play again* starts the next round with the same opponent. Scores add up.
   *Restart* clears the board mid-round. *Leave* ends the game for both.
6. **Watch**: anyone can press *Watch* and type the code to see a game that is being played.
7. **History**: press *History*. *Your games* is a table of every game saved from this browser
   (each round is one game), newest first. You can also search any room code to list its rounds
   in the same table (*Show your games* goes back). *View* opens the game: the moves (oldest
   first) beside a board that replays them, one move every 2 seconds. *All games* goes back to the
   list. Like the lobby, the page fits on one screen and does not scroll.

## Game history

- The browser keeps one `playerid` (UUID) for Player 1 and one for Player 2, made the first time
  that seat is played.
- Each round is one game. Its `gameid` is a UUID version 5 made from the round key (room code
  and round number), so both players save to the same game without asking the server.
- After the servlet accepts a move, the player who made it calls `POST /api/v1/games/save` with
  `gameid`, `playerid`, `playerName` ("Player 1" or "Player 2"), `symbol`, `location` and
  `datesave`. Spectators never save.
- The moves table shows the `playerName` returned by `GET /api/v1/games/{gameid}`.
- *Your games* calls `GET /api/v1/players/{playerid}/games` for the Player 1 and Player 2 ids of
  this browser and lists **every returned game in a table** (Room, Round, Game ID, View), newest
  first, 5 per page. A `404` means that player has no saved games yet.
- The Room and Round columns come from the browser: when a move is saved, it also keeps which
  round key the `gameid` belongs to (`localStorage`, key `ttt-game-rooms`), because a `gameid`
  cannot be turned back into a room code. A game saved before this was added, or from another
  browser, has no room there; it is still listed, with a dash in Room and Round.
- *Search by room code* finds the games of any room. Because the `gameid` comes from the room
  code and round number, the browser works out the `gameid` of round 1, 2, 3 ... and calls
  `GET /api/v1/games/{gameid}` for each one. A round with moves is listed (5 per page); a `404`
  means that round has nothing saved. The search stops after 3 empty rounds in a row (a round can
  be empty when it is restarted before any move) or at round 50.
- *View* calls `GET /api/v1/games/{gameid}` and shows the moves in ascending `datesave` order,
  with the replay. When a call fails, the service's `msg` is shown.
- History keeps no copy of the games or moves: every open, search and *View* asks the service
  again (`cache: "no-store"`), and the service reads the record files on every request. A game
  whose files are deleted from the records folder is gone the next time History is opened.

## Leaving the game

- **Leave** ends the game: the room is reset on the server and the opponent sees "Opponent left".
- **Closing or refreshing the tab** does the same. The browser fires `pagehide`, and the page
  sends one reset request with `fetch(..., { keepalive: true })` so it still goes out while the
  tab closes. There is no heartbeat or timer: the opponent finds out on its normal board poll
  (about one second).
- A spectator closing the tab does not end the game.
- If the browser crashes or the network drops, no `pagehide` is sent; the opponent can still
  press *Leave*.
- Nothing about the game is kept in the browser. Only the two playerids (sent with every saved
  move) and the room of each saved gameid (for *Your games*) are kept in `localStorage`.

## Project structure

```
WebContent/
├── index.html                 page shell: <div id="app">, css/main.css, js/main.js
├── css/
│   ├── main.css               @imports the files below in cascade order
│   ├── base/                  variables, fonts, reset, utilities, animations
│   ├── layout/app.css         wooden frame, chalkboard, .screen wrapper
│   ├── components/            one file per UI component
│   └── pages/                 home, lobby, game, history
├── fonts/  images/  favicon.svg
├── WEB-INF/web.xml            servlet mappings + welcome page
└── js/
    ├── main.js                starts the App
    ├── app/
    │   ├── App.js             creates the services, pages, pop-up and toast and wires them
    │   ├── ScreenManager.js   shows Home, History, Lobby or Game
    │   └── ModalController.js result, waiting, game ended, Leave / Restart, How to Play
    ├── pages/                 HomePage, LobbyPage, GamePage, HistoryPage
    ├── components/            UIComponent (base class), Board, TopBar, TurnBanner,
    │                          GameActions, Scoreboard, PlayerCard, HomeHero, RoomForm,
    │                          HowToPlay, Modal, Toast, GamesTable, MovesTable, ReplayBoard,
    │                          icons (SVG icons built with createElementNS)
    ├── game/
    │   ├── GameController.js  game state and actions (create, join, watch, play, leave,
    │   │                      tab close)
    │   ├── PlayerSync.js      what a player asks the servlets every second
    │   ├── SpectatorSync.js   what a spectator asks the servlets
    │   ├── Poller.js          polling every second, connection lost / back
    │   ├── MoveRecorder.js    saves my move to the web service
    │   ├── GameRules.js       win, draw, turn, valid moves
    │   ├── RoomKey.js         room code (UUID) and round keys
    │   ├── GameId.js          gameid (UUID v5) of a round
    │   ├── RoomHistory.js     finds your games and the saved rounds of a room code (History)
    │   ├── GameRooms.js       remembers which room each saved gameid belongs to
    │   └── PlayerProfile.js   Player 1 / Player 2 playerid
    ├── api/
    │   ├── ServletApi.js      createGame, move, reset, check, board
    │   └── HistoryApi.js      save a move, games of a player, moves of a game
    ├── config/                game.js (rules, timings), server.js (URLs), text.js (all text)
    └── utils/                 storage, uuid, dates, clipboard
```

Every page and component extends `UIComponent`:

```js
class UIComponent {
    constructor(props) {
        this.props = props;
        this.initializeElements();
        this.setAttributes();
        this.appendElements();
        this.bindEvents();
    }
    render(target) { ... }
}
```

Pages only put components together, for example `GamePage` renders `TopBar`, `Scoreboard`,
`TurnBanner`, `Board` and `GameActions`.

No `innerHTML` and no `alert()`. Text goes in with `textContent`, elements are created with
`document.createElement()`, and messages use the `Modal` and `Toast` components.

## Requirement checklist

| Requirement | Where |
|---|---|
| 3x3 grid, X and O, X goes first | `Board.js`, `GameRules.getNextMark()` |
| Turns, valid moves only | `GameRules.getMoveError()`; wrong move = shake + toast |
| Win / draw detection | `GameRules.checkWin()`, `checkDraw()`, `getOutcome()` |
| No start until two players (lobby) | `LobbyPage.js`, `PlayerSync.pollLobby()` |
| Two instances in sync | `Poller` + `PlayerSync` / `SpectatorSync` poll `board` / `check` every second |
| Create with a generated UUID code, join with a key | `RoomForm.js`, `RoomKey.generate()` |
| Room shown in game, turn indicator | `TopBar.js`, `TurnBanner.js` |
| Pop-ups: win, lose, draw, play again, quit, restart | `ModalController.js` |
| Play again with the same player | `GameController.playAgain()` (new round key `ROOM-R2` ...) |
| Restart mid-round | `GameController.restartRound()`, `PlayerSync.handleRoundGone()` |
| Game ends when a player leaves | `GameController.leaveGame()`, `endSession()` |
| Game ends when a player closes the tab | `GameController.handlePageHide()`, `ServletApi.resetGameOnExit()` |
| Save every move to the web service | `MoveRecorder.js`, `HistoryApi.saveMove()` |
| History link, games table, moves in date order | `RoomForm.js`, `HistoryPage.js`, `GamesTable.js`, `MovesTable.js` |
| Games of the player in a table (`GET /players/{playerid}/games`) | *Your games*, `RoomHistory.findPlayerGames()`, `HistoryApi.getPlayerGames()`, `GamesTable.js` |
| History by room code (one game per round) | `HistoryPage.js`, `RoomHistory.findGames()` |
| Replay every 2 seconds with a Replay button | `ReplayBoard.js` |
| Scoreboard until a player leaves | `Scoreboard.js` |
| Spectator view | Watch tab, `GameController.watchRoom()`, `SpectatorSync.js` |
| Responsive, no scrolling | media queries 1024 / 768 / 480 / 360 px, `100dvh` layout |
