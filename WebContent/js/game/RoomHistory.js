import { MAX_EMPTY_ROUNDS, MAX_ROOM_ROUNDS } from "../config/game.js";
import { ERRORS } from "../config/text.js";
import { GameId } from "./GameId.js";
import { RoomKey } from "./RoomKey.js";

const NOT_FOUND = 404;

export class RoomHistory {
  constructor(historyApi) {
    this.historyApi = historyApi;
  }

  async findGames(key) {
    const games = [];
    let emptyRounds = 0;
    for (let round = 1; round <= MAX_ROOM_ROUNDS && emptyRounds < MAX_EMPTY_ROUNDS; round += 1) {
      const gameid = await RoomHistory.gameIdFor(key, round);
      if (!gameid) {
        return { ok: false, msg: ERRORS.ROOM_SEARCH_UNSUPPORTED, games };
      }
      const result = await this.historyApi.getGameMoves(gameid);
      if (RoomHistory.hasMoves(result)) {
        games.push({ gameid, round });
        emptyRounds = 0;
      } else if (result.status === NOT_FOUND) {
        emptyRounds += 1;
      } else {
        return { ok: false, msg: result.msg, games };
      }
    }
    return { ok: true, games };
  }

  static async gameIdFor(key, round) {
    try {
      return await GameId.forRound(RoomKey.forRound(key, round));
    } catch (error) {
      return null;
    }
  }

  static hasMoves(result) {
    return result.ok && Boolean(result.data) && Array.isArray(result.data.list) && result.data.list.length > 0;
  }
}
