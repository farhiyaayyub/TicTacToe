import { MAX_EMPTY_ROUNDS, MAX_RECENT_ROOMS, MAX_ROOM_ROUNDS } from "../config/game.js";
import { ERRORS } from "../config/text.js";
import { GameId } from "./GameId.js";
import { GameRooms } from "./GameRooms.js";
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

  // Rooms played in this browser, newest first. The games come from
  // GET /players/{playerid}/games; the room of each game is remembered by GameRooms.
  async findRecentRooms(playerIds) {
    const savedGameIds = new Set();
    for (const playerId of playerIds) {
      const result = await this.historyApi.getPlayerGames(playerId);
      if (result.status === NOT_FOUND) {
        continue;
      }
      if (!result.ok || !result.data || !Array.isArray(result.data.list)) {
        return { ok: false, msg: result.msg, rooms: [] };
      }
      result.data.list.forEach((game) => savedGameIds.add(game.gameid));
    }

    const rounds = new Map();
    Object.entries(GameRooms.read()).reverse().forEach(([gameid, roundKey]) => {
      if (savedGameIds.has(gameid)) {
        const key = RoomKey.baseOf(roundKey);
        rounds.set(key, (rounds.get(key) || 0) + 1);
      }
    });
    const rooms = [...rounds].slice(0, MAX_RECENT_ROOMS).map(([key, count]) => ({ key, rounds: count }));
    return { ok: true, rooms };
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
