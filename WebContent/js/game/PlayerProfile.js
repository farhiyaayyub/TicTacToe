import { MARKS } from "../config/game.js?v=20261215c";
import { TEXT } from "../config/text.js?v=20261215c";
import { readJson, writeJson } from "../utils/storage.js?v=20261215c";
import { createUuid } from "../utils/uuid.js?v=20261215c";

const PLAYER_IDS_KEY = "ttt-player-ids";
const LAST_MARK_KEY = "ttt-last-mark";
const NAMES = Object.freeze({ [MARKS.X]: TEXT.PLAYER_ONE, [MARKS.O]: TEXT.PLAYER_TWO });

export class PlayerProfile {
  static forMark(mark) {
    const ids = PlayerProfile.readIds();
    if (!ids[mark]) {
      ids[mark] = createUuid();
      writeJson(localStorage, PLAYER_IDS_KEY, ids);
    }
    writeJson(localStorage, LAST_MARK_KEY, mark);
    return { id: ids[mark], name: NAMES[mark] };
  }

  static list() {
    const ids = PlayerProfile.readIds();
    return [MARKS.X, MARKS.O]
      .filter((mark) => ids[mark])
      .map((mark) => ({ id: ids[mark], name: NAMES[mark] }));
  }

  static getLastId() {
    const ids = PlayerProfile.readIds();
    return ids[readJson(localStorage, LAST_MARK_KEY)] || null;
  }

  static readIds() {
    const ids = readJson(localStorage, PLAYER_IDS_KEY);
    return ids && typeof ids === "object" ? ids : {};
  }
}
