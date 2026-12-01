// Weather state machine: clear skies, snowfall and the blizzard that can
// crash your warmth. Aurora shows on clear nights.
export class Weather {
  constructor(rng) {
    this.rng = rng;
    this.kind = 'clear'; // 'clear' | 'snow' | 'blizzard'
    this.timer = 50;
    this.wind = 0;
    this.gust = 0;
  }

  update(dt, cycle) {
    this.timer -= dt;
    this.gust = Math.sin(performance.now() / 900) * 0.5 + 0.5;
    if (this.timer > 0) return;
    const roll = this.rng();
    const night = cycle.isNight;
    if (roll < 0.22) {
      this.kind = 'blizzard';
      this.timer = 26 + this.rng() * 20;
    } else if (roll < 0.55) {
      this.kind = 'snow';
      this.timer = 35 + this.rng() * 30;
    } else {
      this.kind = 'clear';
      this.timer = night ? 40 + this.rng() * 30 : 45 + this.rng() * 35;
    }
    this.wind = this.kind === 'blizzard' ? 1 : this.kind === 'snow' ? 0.35 : 0.08;
  }

  get label() {
    if (this.kind === 'blizzard') return 'Blizzard';
    if (this.kind === 'snow') return 'Snowfall';
    return 'Clear';
  }

  get snowRate() {
    if (this.kind === 'blizzard') return 1;
    if (this.kind === 'snow') return 0.45;
    return 0.06;
  }

  // Aurora ribbons: strongest on clear nights, hidden by blizzard cloud.
  auroraStrength(cycle) {
    if (this.kind === 'blizzard') return 0.08;
    const base = cycle.darkness;
    return this.kind === 'clear' ? base : base * 0.45;
  }
}
