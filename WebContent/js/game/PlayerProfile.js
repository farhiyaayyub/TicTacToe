import { PLAYER_NAME_FORBIDDEN, PLAYER_NAME_FORBIDDEN_ALL, PLAYER_NAME_MAX } from "../config/game.js?v=20261215a";
import { ERRORS } from "../config/text.js?v=20261215a";
import { readJson, writeJson } from "../utils/storage.js?v=20261215a";
import { createUuid } from "../utils/uuid.js?v=20261215a";

const PLAYERS_KEY = "ttt-players";
const LAST_PLAYER_KEY = "ttt-last-player";

export class PlayerProfile {
  static normalize(rawName) {
    return String(rawName).trim();
  }

  static clean(rawName) {
    return String(rawName).replace(PLAYER_NAME_FORBIDDEN_ALL, "");
  }

  static validate(name) {
    if (name.length === 0) {
      return ERRORS.NAME_REQUIRED;
    }
    if (name.length > PLAYER_NAME_MAX) {
      return ERRORS.NAME_TOO_LONG;
    }
    if (PLAYER_NAME_FORBIDDEN.test(name)) {
      return ERRORS.NAME_INVALID;
    }
    return null;
  }

  static getOrCreate(name) {
    const players = PlayerProfile.readAll();
    const key = name.toLowerCase();
    const player = { id: players[key] ? players[key].id : createUuid(), name };
    players[key] = player;
    writeJson(localStorage, PLAYERS_KEY, players);
    writeJson(localStorage, LAST_PLAYER_KEY, key);
    return player;
  }

  static list() {
    return Object.values(PlayerProfile.readAll()).sort((a, b) => a.name.localeCompare(b.name));
  }

  static getLast() {
    const key = readJson(localStorage, LAST_PLAYER_KEY);
    return PlayerProfile.readAll()[key] || null;
  }

  static readAll() {
    const players = readJson(localStorage, PLAYERS_KEY);
    return players && typeof players === "object" ? players : {};
  }
}
