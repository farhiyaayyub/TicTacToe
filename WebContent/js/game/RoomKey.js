import { ROOM_KEY_LENGTH, ROOM_KEY_PATTERN, ROUND_SEPARATOR } from "../config/game.js";
import { ERRORS } from "../config/text.js";
import { createUuid } from "../utils/uuid.js";

export class RoomKey {
  static normalize(rawKey) {
    return String(rawKey).trim().toUpperCase();
  }

  static validate(key) {
    if (key.length === 0) {
      return ERRORS.KEY_REQUIRED;
    }
    if (!ROOM_KEY_PATTERN.test(key)) {
      return ERRORS.KEY_INVALID;
    }
    return null;
  }

  static generate() {
    return createUuid().replaceAll("-", "").slice(0, ROOM_KEY_LENGTH).toUpperCase();
  }

  static forRound(baseKey, round) {
    return round === 1 ? baseKey : `${baseKey}${ROUND_SEPARATOR}${round}`;
  }

  static baseOf(roundKey) {
    return String(roundKey).split(ROUND_SEPARATOR)[0];
  }

  static roundOf(roundKey) {
    const round = Number(String(roundKey).split(ROUND_SEPARATOR)[1]);
    return Number.isInteger(round) && round > 1 ? round : 1;
  }
}
