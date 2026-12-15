import { HISTORY_API_ROOT, HISTORY_PATHS } from "../config/server.js?v=20261215a";
import { ERRORS } from "../config/text.js?v=20261215a";

export class HistoryApi {
  saveMove(record) {
    return this.request(HISTORY_PATHS.SAVE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
  }

  getPlayerGames(playerId, page, size) {
    const query = new URLSearchParams({ page, size }).toString();
    const id = encodeURIComponent(playerId);
    return this.request(`${HISTORY_PATHS.PLAYERS}/${id}/${HISTORY_PATHS.GAMES}?${query}`);
  }

  getGameMoves(gameId) {
    return this.request(`${HISTORY_PATHS.GAMES}/${encodeURIComponent(gameId)}`);
  }

  async request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${HISTORY_API_ROOT}/${path}`, {
        ...options,
        cache: "no-store",
        headers: { Accept: "application/json", ...options.headers },
      });
    } catch (error) {
      return { ok: false, status: 0, msg: ERRORS.HISTORY_OFFLINE, data: null };
    }
    const data = await HistoryApi.readJson(response);
    const msg = data && data.msg ? data.msg : ERRORS.HISTORY_UNEXPECTED;
    return { ok: response.ok, status: response.status, msg, data };
  }

  static async readJson(response) {
    try {
      return await response.json();
    } catch (error) {
      return null;
    }
  }
}
