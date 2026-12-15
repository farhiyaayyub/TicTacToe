import { MAX_WATCH_ROUNDS, PHASES } from "../config/game.js?v=20261215a";
import { SERVER_REPLY } from "../config/server.js?v=20261215a";
import { GameRules } from "./GameRules.js?v=20261215a";
import { RoomKey } from "./RoomKey.js?v=20261215a";

export class SpectatorSync {
  constructor(game) {
    this.game = game;
  }

  async poll(phase) {
    if (phase === PHASES.PLAYING || phase === PHASES.ROUND_OVER) {
      await this.pollRound();
    }
  }

  async findLiveRound(key) {
    const rounds = Array.from({ length: MAX_WATCH_ROUNDS }, (_, i) => i + 1);
    const replies = await Promise.all(
      rounds.map((round) => this.game.api.getBoard(RoomKey.forRound(key, round))),
    );
    for (let i = replies.length - 1; i >= 0; i -= 1) {
      const cells = GameRules.parseBoard(replies[i]);
      if (cells) {
        return { round: rounds[i], cells };
      }
    }
    return null;
  }

  async pollRound() {
    const { game } = this;
    const { roundKey, phase } = game.getState();
    if (phase === PHASES.PLAYING) {
      const cells = GameRules.parseBoard(await game.api.getBoard(roundKey));
      if (cells && game.isStillOn(roundKey, phase)) {
        game.applyBoard(cells);
        return;
      }
    }
    const nextCells = GameRules.parseBoard(await game.api.getBoard(game.getNextRoundKey()));
    if (!game.isStillOn(roundKey, phase)) {
      return;
    }
    if (nextCells) {
      game.enterRound(game.getState().round + 1);
      game.applyBoard(nextCells);
      return;
    }
    await this.checkRoundGone(roundKey, phase);
  }

  async checkRoundGone(roundKey, phase) {
    const { game } = this;
    if (phase === PHASES.PLAYING) {
      game.countMissedPoll();
      return;
    }
    const reply = await game.api.getBoard(roundKey);
    if (game.isStillOn(roundKey, phase) && reply === SERVER_REPLY.NOT_STARTED) {
      game.endSession();
    }
  }
}
