export const SERVER_ROOT_OVERRIDE = "";
export const SERVLET_PATH = "tictactoeserver";

export const ENDPOINTS = Object.freeze({
  CREATE: "createGame",
  MOVE: "move",
  RESET: "reset",
  CHECK: "check",
  BOARD: "board",
});

export const SERVER_REPLY = Object.freeze({
  ALREADY_STARTED: "[GAME ALREADY STARTED]",
  NOT_STARTED: "[GAME NOT YET STARTED]",
  TAKEN: "[TAKEN]",
  TRUE: "true",
});

export const HISTORY_API_ROOT = "http://localhost:8081/rest";

export const HISTORY_PATHS = Object.freeze({
  SAVE: "game/save",
  GAME: "game",
  PLAYER: "player",
  GAMES: "games",
});

export const HISTORY_PAGE_SIZE = 5;
