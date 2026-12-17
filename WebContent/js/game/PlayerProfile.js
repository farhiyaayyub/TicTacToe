import { MARKS } from "../config/game.js";
import { TEXT } from "../config/text.js";
import { readJson, writeJson } from "../utils/storage.js";
import { createUuid } from "../utils/uuid.js";

const PLAYER_IDS_KEY = "ttt-player-ids";
const NAMES = Object.freeze({ [MARKS.X]: TEXT.PLAYER_ONE, [MARKS.O]: TEXT.PLAYER_TWO });

export class PlayerProfile {
  static forMark(mark) {
    const ids = PlayerProfile.readIds();
    if (!ids[mark]) {
      ids[mark] = createUuid();
      writeJson(localStorage, PLAYER_IDS_KEY, ids);
    }
    return { id: ids[mark], name: NAMES[mark] };
  }

  static allIds() {
    return Object.values(PlayerProfile.readIds()).filter(Boolean);
  }

  static readIds() {
    const ids = readJson(localStorage, PLAYER_IDS_KEY);
    return ids && typeof ids === "object" ? ids : {};
  }
}
