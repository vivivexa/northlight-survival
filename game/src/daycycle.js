// Day-night clock: drives darkness, aurora strength and the night director.
import { CLOCK } from './tuning.js';

export class DayCycle {
  constructor() {
    this.day = 1;
    this.hour = CLOCK.startHour;
    this.nightAnnounced = false;
  }

  advance(dt) {
    this.hour += dt / CLOCK.secondsPerHour;
    if (this.hour >= 24) {
      this.hour -= 24;
      this.day += 1;
      this.nightAnnounced = false;
    }
  }

  get phase() {
    const h = this.hour;
    if (h >= 5 && h < 7.5) return 'Dawn';
    if (h >= 7.5 && h < 16.5) return 'Day';
    if (h >= 16.5 && h < 19) return 'Dusk';
    return 'Night';
  }

  get isNight() {
    return this.hour >= CLOCK.nightStart || this.hour < CLOCK.nightEnd;
  }

  // 0 in full daylight, 1 in deep night; smooth ramps at dawn and dusk.
  get darkness() {
    const h = this.hour;
    if (h >= 8 && h < 16.5) return 0;
    if (h >= 16.5 && h < 19.5) return (h - 16.5) / 3;
    if (h >= 19.5 || h < 4.5) return 1;
    if (h >= 4.5 && h < 8) return 1 - (h - 4.5) / 3.5;
    return 0;
  }

  get clockLabel() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  get label() {
    return `Day ${this.day} · ${this.phase} · ${this.clockLabel}`;
  }
}
