import { ROOM_KEY_LENGTH, ROOM_KEY_PATTERN, ROUND_SEPARATOR } from "../config/game.js?v=20261215a";
import { ERRORS } from "../config/text.js?v=20261215a";
import { createUuid } from "../utils/uuid.js?v=20261215a";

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
}
