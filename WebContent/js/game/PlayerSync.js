import { MARKS, PHASES } from "../config/game.js?v=20261215b";
import { SERVER_REPLY } from "../config/server.js?v=20261215b";
import { TEXT } from "../config/text.js?v=20261215b";
import { GameRules } from "./GameRules.js?v=20261215b";

export class PlayerSync {
  constructor(game) {
    this.game = game;
    this.polls = {
      [PHASES.LOBBY]: () => this.pollLobby(),
      [PHASES.PLAYING]: () => this.pollRound(),
      [PHASES.ROUND_OVER]: () => this.pollRound(),
      [PHASES.REMATCH_WAIT]: () => this.pollNextRound(),
      [PHASES.RESTART_WAIT]: () => this.pollNextRound(),
    };
  }

  async poll(phase) {
    const poll = this.polls[phase];
    if (poll) {
      await poll();
    }
  }

  async pollLobby() {
    const { game } = this;
    const { roundKey, lobbyReady } = game.getState();
    if (lobbyReady) {
      return;
    }
    const started = await game.api.isGameStarted(roundKey);
    if (started && game.isStillOn(roundKey, PHASES.LOBBY)) {
      game.showLobbyReady();
    }
  }

  async pollRound() {
    const { game } = this;
    const { roundKey, phase } = game.getState();
    const reply = await game.api.getBoard(roundKey);
    if (!game.isStillOn(roundKey, phase)) {
      return;
    }
    if (reply === SERVER_REPLY.NOT_STARTED) {
      await this.handleRoundGone();
      return;
    }
    game.applyBoard(GameRules.parseBoard(reply));
  }

  async handleRoundGone() {
    const { game } = this;
    const nextKey = game.getNextRoundKey();
    const reply = await game.api.createGame(nextKey);
    if (reply === MARKS.O) {
      game.enterRound(game.getState().round + 1);
      game.notify(TEXT.TOAST_RESTARTED);
      return;
    }
    if (reply === MARKS.X) {
      await game.api.resetGame(nextKey);
    }
    game.endSession();
  }

  async pollNextRound() {
    const { game } = this;
    const { roundKey, phase, round } = game.getState();
    const started = await game.api.isGameStarted(game.getNextRoundKey());
    if (!game.isStillOn(roundKey, phase)) {
      return;
    }
    if (started) {
      game.enterRound(round + 1);
      return;
    }
    if (phase === PHASES.RESTART_WAIT) {
      game.countMissedPoll();
      return;
    }

    const reply = await game.api.getBoard(roundKey);
    if (game.isStillOn(roundKey, phase) && reply === SERVER_REPLY.NOT_STARTED) {
      game.endSession();
    }
  }
}
