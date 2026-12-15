import { MAX_FAILED_POLLS, POLL_INTERVAL_MS } from "../config/game.js?v=20261215a";

export class Poller {
  constructor(handlers) {
    this.handlers = handlers;
    this.run = 0;
    this.timer = null;
    this.failedTicks = 0;
  }

  start() {
    this.stop();
    this.failedTicks = 0;
    this.schedule(this.run);
  }

  stop() {
    this.run += 1;
    clearTimeout(this.timer);
  }

  schedule(run) {
    this.timer = setTimeout(() => this.runTick(run), POLL_INTERVAL_MS);
  }

  async runTick(run) {
    if (run !== this.run) {
      return;
    }
    try {
      await this.handlers.tick();
      this.markSuccess();
    } catch (error) {
      this.markFailure();
    }
    if (run === this.run) {
      this.schedule(run);
    }
  }

  markSuccess() {
    if (this.failedTicks >= MAX_FAILED_POLLS) {
      this.handlers.onConnectionBack();
    }
    this.failedTicks = 0;
  }

  markFailure() {
    this.failedTicks += 1;
    if (this.failedTicks === MAX_FAILED_POLLS) {
      this.handlers.onConnectionLost();
    }
  }
}
