/* =====================================================================
 ApiService.js - talks to the instructor's servlets on Payara

 One method per servlet: createGame, move, reset, check and board.
 Each one sends a GET request to /<context root>/tictactoeserver/<servlet>
 and returns the plain-text reply. resetGameOnExit() still sends the
 request while the tab is closing (keepalive).
 ===================================================================== */

import { ENDPOINTS, ERRORS, SERVER_PATH, SERVER_REPLY, SERVER_ROOT_OVERRIDE } from "../utils/config.js";

export class ApiService {
  constructor() {
    this.serverRoot = this.getServerRoot();
  }

  // The page and the servlets are in the same WAR, e.g. http://localhost:8080/tictactoe/
  getServerRoot() {
    if (SERVER_ROOT_OVERRIDE) {
      return SERVER_ROOT_OVERRIDE;
    }
    const contextRoot = window.location.pathname.split("/")[1];
    return `${window.location.origin}/${contextRoot}/`;
  }

  buildUrl(endpoint, params) {
    const query = new URLSearchParams(params).toString();
    return `${this.serverRoot}${SERVER_PATH}/${endpoint}?${query}`;
  }

  // Sends a GET request and returns the plain-text reply.
  async request(endpoint, params) {
    let response;
    try {
      response = await fetch(this.buildUrl(endpoint, params), { cache: "no-store" });
    } catch (error) {
      throw new Error(ERRORS.SERVER_DOWN, { cause: error });
    }
    if (!response.ok) {
      throw new Error(ERRORS.SERVER_DOWN);
    }
    const text = await response.text();
    return text.trim();
  }

  // Returns 'X' (new game), 'O' (joined a waiting game) or '[GAME ALREADY STARTED]'.
  createGame(key) {
    return this.request(ENDPOINTS.CREATE, { key });
  }

  // Returns the new board text, or '[TAKEN]'.
  move(key, mark, x, y) {
    return this.request(ENDPOINTS.MOVE, { key, tile: mark, y, x });
  }

  // Deletes the game on the server.
  resetGame(key) {
    return this.request(ENDPOINTS.RESET, { key });
  }

  // True when the game exists and has two players.
  async isGameStarted(key) {
    const reply = await this.request(ENDPOINTS.CHECK, { key });
    return reply === SERVER_REPLY.TRUE;
  }

  // Returns the board text, or '[GAME NOT YET STARTED]'.
  getBoard(key) {
    return this.request(ENDPOINTS.BOARD, { key });
  }

  // Used while the tab is closing: keepalive lets the request finish after the page is gone.
  resetGameOnExit(key) {
    const url = this.buildUrl(ENDPOINTS.RESET, { key });
    fetch(url, { cache: "no-store", keepalive: true }).catch(() => {});
  }
}
