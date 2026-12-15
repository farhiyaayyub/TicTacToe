import { GAME_ID_NAMESPACE } from "../config/game.js?v=20261215d";
import { bytesToUuid, uuidToBytes } from "../utils/uuid.js?v=20261215d";

const NAMESPACE_BYTES = uuidToBytes(GAME_ID_NAMESPACE);
const UUID_BYTES = 16;

export class GameId {
  static async forRound(roundKey) {
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (!subtle) {
      return null;
    }
    const name = new TextEncoder().encode(roundKey);
    const data = new Uint8Array(NAMESPACE_BYTES.length + name.length);
    data.set(NAMESPACE_BYTES);
    data.set(name, NAMESPACE_BYTES.length);
    const hash = new Uint8Array(await subtle.digest("SHA-1", data)).slice(0, UUID_BYTES);
    hash[6] = (hash[6] & 0x0f) | 0x50;
    hash[8] = (hash[8] & 0x3f) | 0x80;
    return bytesToUuid(hash);
  }
}
