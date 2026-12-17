import { ERRORS } from "../config/text.js";
import { formatDateTime } from "../utils/dates.js";
import { GameId } from "./GameId.js";
import { GameRooms } from "./GameRooms.js";

export class MoveRecorder {
  constructor(historyApi) {
    this.historyApi = historyApi;
  }

  async wasUsed(roundKey) {
    let gameid = null;
    try {
      gameid = await GameId.forRound(roundKey);
    } catch (error) {
      return false;
    }
    const result = await this.historyApi.getGameMoves(gameid);
    return result.ok && Boolean(result.data) && Array.isArray(result.data.list) && result.data.list.length > 0;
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
    GameRooms.remember(gameid, roundKey);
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
