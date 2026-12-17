import { MAX_EMPTY_ROUNDS, MAX_ROOM_ROUNDS } from "../config/game.js";
import { ERRORS } from "../config/text.js";
import { GameId } from "./GameId.js";
import { GameRooms } from "./GameRooms.js";
import { RoomKey } from "./RoomKey.js";

const NOT_FOUND = 404;

export class RoomHistory {
  constructor(historyApi) {
    this.historyApi = historyApi;
  }

  // Every saved game of the players of this browser, from GET /players/{playerid}/games.
  // Newest first. Room and round come from GameRooms; games saved before it existed have none.
  async findPlayerGames(playerIds) {
    const savedIds = [];
    for (const playerId of playerIds) {
      const result = await this.historyApi.getPlayerGames(playerId);
      if (result.status === NOT_FOUND) {
        continue;
      }
      if (!result.ok || !result.data || !Array.isArray(result.data.list)) {
        return { ok: false, msg: result.msg, games: [] };
      }
      result.data.list.forEach((game) => savedIds.push(game.gameid));
    }

    const saved = new Set(savedIds);
    const rooms = GameRooms.read();
    const known = Object.keys(rooms).reverse().filter((gameid) => saved.has(gameid));
    const unknown = [...saved].filter((gameid) => !rooms[gameid]).reverse();
    const games = [...known, ...unknown].map((gameid) => RoomHistory.describe(gameid, rooms[gameid]));
    return { ok: true, games };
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
        games.push({ gameid, room: key, round });
        emptyRounds = 0;
      } else if (result.status === NOT_FOUND) {
        emptyRounds += 1;
      } else {
        return { ok: false, msg: result.msg, games };
      }
    }
    return { ok: true, games };
  }

  static describe(gameid, roundKey) {
    if (!roundKey) {
      return { gameid, room: null, round: null };
    }
    return { gameid, room: RoomKey.baseOf(roundKey), round: RoomKey.roundOf(roundKey) };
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
