/* =====================================================================
 config.js - all constants and all on-screen text

 Server: the servlet path, endpoint names and the exact server replies.
 Game rules: board size, marks, the 8 winning lines, outcomes, move errors.
 Room key: length limits, allowed characters, round key separator.
 Session: roles, game phases and timing (polling every second, delays).
 Text: every label, message and error shown on screen, in one place.
 No logic here: the other files import what they need from this file.
 ===================================================================== */

// ---------------------------------------------------------------------
// Server (servlets inside tictactoe.war)
// ---------------------------------------------------------------------

// Leave empty when the page is served by Payara from the same WAR.
// When using VS Code Live Server, set it to 'http://localhost:8080/tictactoe/'.
export const SERVER_ROOT_OVERRIDE = "";
export const SERVER_PATH = "tictactoeserver";

export const ENDPOINTS = Object.freeze({
  CREATE: "createGame",
  MOVE: "move",
  RESET: "reset",
  CHECK: "check",
  BOARD: "board",
});

// Exact replies of the servlets.
export const SERVER_REPLY = Object.freeze({
  ALREADY_STARTED: "[GAME ALREADY STARTED]",
  NOT_STARTED: "[GAME NOT YET STARTED]",
  TAKEN: "[TAKEN]",
  TRUE: "true",
});

// ---------------------------------------------------------------------
// Game rules
// ---------------------------------------------------------------------

export const BOARD_SIZE = 3;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
export const BOARD_SEPARATOR = ":";
export const EMPTY = "";
export const MARKS = Object.freeze({ X: "X", O: "O" });

// Every row, column and diagonal as cell indexes (index = row * 3 + column).
export const WIN_LINES = Object.freeze([
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
]);

export const OUTCOME = Object.freeze({ PLAYING: "playing", WIN: "win", DRAW: "draw" });
export const MOVE_ERROR = Object.freeze({ OVER: "over", TURN: "turn", TAKEN: "taken" });

// ---------------------------------------------------------------------
// Room key
// ---------------------------------------------------------------------

export const ROOM_KEY_MIN = 4;
export const ROOM_KEY_MAX = 12;
export const ROOM_KEY_PATTERN = /^[A-Z0-9]+$/;
// Generated keys are the first 8 characters of a UUID, e.g. "3F9A1C7B".
export const UUID_KEY_LENGTH = 8;
// Every new round is a new server game: ROOM, ROOM-R2, ROOM-R3 ...
export const ROUND_SEPARATOR = "-R";

// ---------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------

export const ROLES = Object.freeze({ PLAYER: "player", SPECTATOR: "spectator" });

export const PHASES = Object.freeze({
  HOME: "home",
  LOBBY: "lobby", // waiting for the second player
  PLAYING: "playing",
  ROUND_OVER: "roundOver", // win or draw, result pop-up
  REMATCH_WAIT: "rematchWait", // I pressed Play again, waiting for opponent
  RESTART_WAIT: "restartWait", // I restarted mid-round, waiting for opponent
  ENDED: "ended", // opponent left
});

export const POLL_INTERVAL_MS = 1000;
export const LOBBY_READY_MS = 1400; // "Both players ready" before the board shows
export const RESULT_DELAY_MS = 1200; // time to see the winning line
export const TOAST_MS = 2600;
export const MAX_FAILED_POLLS = 3;
export const MAX_MISSED_POLLS = 8; // restart / spectator: give up after this many

// ---------------------------------------------------------------------
// Text shown on screen
// ---------------------------------------------------------------------

export const TEXT = Object.freeze({
  APP_TITLE: "Tic Tac Toe",
  TAGLINE: "Two players, two screens, one room code. Three in a row wins!",

  TAB_CREATE: "Create",
  TAB_JOIN: "Join",
  TAB_WATCH: "Watch",
  HOW_TO_PLAY: "How to Play",
  GOT_IT: "Got it!",

  COPY: "Copy",
  COPIED: "Room code copied!",
  ROOM: "Room",
  ROUND: "Round",
  DRAWS: "Draws",
  YOU: "You",
  OPPONENT: "Opponent",
  PLAYER_ONE: "Player 1",
  PLAYER_TWO: "Player 2",
  SPECTATING: "Spectating",

  RESTART: "Restart",
  LEAVE: "Leave",
  STOP_WATCHING: "Stop watching",
  PLAY_AGAIN: "Play again",
  BACK_HOME: "Back to home",
  CANCEL: "Cancel",
  STAY: "Stay",
  KEEP_WATCHING: "Keep watching",

  LOBBY_TITLE: "Game Lobby",
  LOBBY_SHARE: "Share this room code with your friend:",
  LOBBY_WAITING: "Waiting for player...",
  LOBBY_JOINED: "Ready!",
  LOBBY_READY: "Both players are ready. Starting...",
  LOBBY_HINT: "The game starts by itself once Player 2 joins.",
  LOBBY_SPECTATOR: "Waiting for the game in this room to start...",
  LOBBY_CANCEL: "Cancel and go back",

  TURN_YOURS: "Your turn",
  TURN_YOURS_HINT: (mark) => `Tap an empty square to place your ${mark}.`,
  TURN_THEIRS: "Opponent's turn",
  TURN_THEIRS_HINT: "Waiting for your opponent to move...",
  TURN_SPECTATOR: (mark) => `${mark}'s turn`,
  TURN_SPECTATOR_HINT: "You are watching this game live.",
  TURN_OVER: "Round over",
  TURN_OVER_HINT: "Choose what to do next.",

  RESULT_WIN: "You win!",
  RESULT_WIN_MSG: "Three in a row. Nicely played!",
  RESULT_LOSE: "You lose",
  RESULT_LOSE_MSG: "Your opponent got three in a row. Try again?",
  RESULT_DRAW: "It's a draw!",
  RESULT_DRAW_MSG: "No more empty squares. Play again to restart the board.",
  RESULT_PLAYER_WINS: (name) => `${name} wins!`,
  RESULT_SPECTATOR_MSG: "The next round will show here when the players start it.",

  REMATCH_TITLE: "Waiting for opponent",
  REMATCH_MSG: "You are ready for the next round. Waiting for your opponent to press Play again...",
  RESTART_TITLE: "Restarting...",
  RESTART_MSG: "Clearing the board for both players...",

  CONFIRM_LEAVE_TITLE: "Leave the game?",
  CONFIRM_LEAVE_MSG: "The game will end for both players and your scores will be lost.",
  CONFIRM_RESTART_TITLE: "Restart this round?",
  CONFIRM_RESTART_MSG: "The board will be cleared for both players. This round will not count.",

  ENDED_TITLE: "Opponent left",
  ENDED_MSG: "Your opponent exited, so the game has ended.",
  ENDED_SPECTATOR_TITLE: "Game ended",
  ENDED_SPECTATOR_MSG: "The players left this room.",

  LOADING: "Please wait...",
  TOAST_NOT_YOUR_TURN: "Not your turn yet. Wait for your opponent.",
  TOAST_TAKEN: "That square is already taken.",
  TOAST_OVER: "This round is over.",
  TOAST_JOINED_EXISTING: "Someone was waiting in that room, so you joined as Player 2 (O).",
  TOAST_RESTARTED: "Your opponent restarted the round.",
  TOAST_CONNECTION_LOST: "Connection lost. Trying again...",
  TOAST_CONNECTION_BACK: "Connected again.",
});

export const FORM_TEXT = Object.freeze({
  create: {
    title: "Create a room",
    description: "You will be Player 1 (X) and go first. Leave the code empty to get a random one.",
    label: "Room code (optional)",
    placeholder: "e.g. ROOM42",
    submit: "Create room",
    optional: true,
    allowGenerate: true,
    generate: "Generate",
  },
  join: {
    title: "Join a room",
    description: "Enter the room code your friend shared. You will be Player 2 (O).",
    label: "Room code",
    placeholder: "e.g. 3F9A1C7B",
    submit: "Join room",
    optional: false,
    allowGenerate: false,
  },
  watch: {
    title: "Watch a game",
    description: "Enter a room code to watch the game live as a spectator.",
    label: "Room code",
    placeholder: "e.g. 3F9A1C7B",
    submit: "Watch game",
    optional: false,
    allowGenerate: false,
  },
});

export const HOW_TO_PLAY_STEPS = Object.freeze([
  {
    title: "Create a room",
    text: "Press Create to get a room code (or type your own). You are X.",
  },
  {
    title: "Share the code",
    text: "Send the code to a friend. They press Join and type it. They are O.",
  },
  { title: "Wait in the lobby", text: "The game starts once both players are in the room." },
  { title: "Take turns", text: "X goes first. Tap an empty square on your turn." },
  { title: "Get three in a row", text: "Across, down or diagonal wins. A full board is a draw." },
  {
    title: "Play again or leave",
    text: "Scores add up each round. Leaving ends the game for both.",
  },
]);

export const ERRORS = Object.freeze({
  KEY_REQUIRED: "Please enter a room code.",
  KEY_TOO_SHORT: `Room codes are at least ${ROOM_KEY_MIN} characters.`,
  KEY_TOO_LONG: `Room codes are at most ${ROOM_KEY_MAX} characters.`,
  KEY_INVALID: "Use letters and numbers only.",
  KEY_IN_USE: "That room is already full. Try another code.",
  NO_ROOM: "No room found with that code. Check the code and try again.",
  ROOM_FULL: "That room already has two players. You can watch it instead.",
  SERVER_DOWN: "Cannot reach the game server. Is Payara running?",
  UNEXPECTED: "The server sent an unexpected reply. Please try again.",
});
