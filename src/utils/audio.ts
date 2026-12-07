export type SfxId = 'draw' | 'release' | 'hit' | 'crit' | 'wall' | 'charge_ready' | 'ui';
export class AudioBus {
  private ctx: AudioContext | null = null; private unlocked = false; private last = new Map<SfxId, number>();
  unlock(): void { const ctx = this.ensure(); if (!ctx) return; if (ctx.state === 'suspended') void ctx.resume(); this.unlocked = true; }
  play(id: SfxId, opts?: { volume?: number }): void {
    const now = performance.now(); if (now - (this.last.get(id) ?? 0) < 40) return; this.last.set(id, now);
    const ctx = this.ensure(); if (!ctx || !this.unlocked) return; if (ctx.state === 'suspended') void ctx.resume();
    const vol = opts?.volume ?? 0.16; const t = ctx.currentTime; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(vol, t);
    const table: Record<SfxId, [OscillatorType, number, number, number]> = {
      draw: ['triangle', 180, 320, 0.09], charge_ready: ['sine', 520, 720, 0.11], release: ['square', 420, 160, 0.13],
      hit: ['sawtooth', 240, 90, 0.1], crit: ['sine', 480, 900, 0.15], wall: ['square', 140, 60, 0.09], ui: ['triangle', 360, 240, 0.07],
    };
    const [type, f0, f1, dur] = table[id]; o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }
  private ensure(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null; this.ctx = new AC();
      }
      return this.ctx;
    } catch { return null; }
  }
}
export const audioBus = new AudioBus();
