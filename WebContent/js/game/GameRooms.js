import { MAX_REMEMBERED_GAMES } from "../config/game.js";
import { readJson, writeJson } from "../utils/storage.js";

const GAME_ROOMS_KEY = "ttt-game-rooms";

// Remembers the round key (room code + round) of every game saved from this browser,
// because a gameid alone cannot be turned back into its room code.
export class GameRooms {
  static remember(gameid, roundKey) {
    const rooms = GameRooms.read();
    if (rooms[gameid] === roundKey) {
      return;
    }
    rooms[gameid] = roundKey;
    const ids = Object.keys(rooms);
    ids.slice(0, Math.max(0, ids.length - MAX_REMEMBERED_GAMES)).forEach((id) => delete rooms[id]);
    writeJson(localStorage, GAME_ROOMS_KEY, rooms);
  }

  static read() {
    const rooms = readJson(localStorage, GAME_ROOMS_KEY);
    return rooms && typeof rooms === "object" ? rooms : {};
  }
}
