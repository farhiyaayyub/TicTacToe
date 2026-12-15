import { ERRORS } from "../config/text.js?v=20261215b";
import { formatDateTime } from "../utils/dates.js?v=20261215b";
import { GameId } from "./GameId.js?v=20261215b";

export class MoveRecorder {
  constructor(historyApi) {
    this.historyApi = historyApi;
  }

  async record({ roundKey, playerId, playerName, symbol, location }) {
    const datesave = formatDateTime(new Date());
    let gameid = null;
    try {
      gameid = await GameId.forRound(roundKey);
    } catch (error) {
      gameid = null;
    }
    if (!gameid) {
      return { ok: false, msg: ERRORS.SAVE_UNSUPPORTED };
    }
    return this.historyApi.saveMove({
      gameid,
      playerid: playerId,
      playerName,
      symbol,
      location,
      datesave,
    });
  }
}
