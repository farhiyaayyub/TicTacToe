import { ENDPOINTS, SERVER_REPLY, SERVER_ROOT_OVERRIDE, SERVLET_PATH } from "../config/server.js?v=20261215b";
import { ERRORS } from "../config/text.js?v=20261215b";

export class ServletApi {
  constructor() {
    this.serverRoot = ServletApi.getServerRoot();
  }

  static getServerRoot() {
    if (SERVER_ROOT_OVERRIDE) {
      return SERVER_ROOT_OVERRIDE;
    }
    const contextRoot = window.location.pathname.split("/")[1];
    return `${window.location.origin}/${contextRoot}/`;
  }

  buildUrl(endpoint, params) {
    const query = new URLSearchParams(params).toString();
    return `${this.serverRoot}${SERVLET_PATH}/${endpoint}?${query}`;
  }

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

  createGame(key) {
    return this.request(ENDPOINTS.CREATE, { key });
  }

  move(key, mark, x, y) {
    return this.request(ENDPOINTS.MOVE, { key, tile: mark, y, x });
  }

  resetGame(key) {
    return this.request(ENDPOINTS.RESET, { key });
  }

  async isGameStarted(key) {
    const reply = await this.request(ENDPOINTS.CHECK, { key });
    return reply === SERVER_REPLY.TRUE;
  }

  getBoard(key) {
    return this.request(ENDPOINTS.BOARD, { key });
  }

  resetGameOnExit(key) {
    const url = this.buildUrl(ENDPOINTS.RESET, { key });
    fetch(url, { cache: "no-store", keepalive: true }).catch(() => {});
  }
}
