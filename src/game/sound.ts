/**
 * Player 1 Run sound: tiny Web Audio blips, no audio files. Off by default; the
 * AudioContext is only created after the player has switched sound on (a user
 * gesture), and nothing plays while it is off.
 */
export type SoundName = "jump" | "coin" | "hit" | "flag" | "win";

type Note = { at: number; freq: number; len: number; type: OscillatorType; gain: number; slideTo?: number };

/** Each sound is a short list of notes (seconds, Hz). */
export const SOUNDS: Record<SoundName, readonly Note[]> = {
  jump: [{ at: 0, freq: 330, slideTo: 620, len: 0.12, type: "square", gain: 0.05 }],
  coin: [
    { at: 0, freq: 880, len: 0.08, type: "square", gain: 0.05 },
    { at: 0.08, freq: 1320, len: 0.14, type: "square", gain: 0.05 },
  ],
  hit: [{ at: 0, freq: 180, slideTo: 50, len: 0.3, type: "sawtooth", gain: 0.07 }],
  flag: [
    { at: 0, freq: 523, len: 0.09, type: "square", gain: 0.045 },
    { at: 0.09, freq: 659, len: 0.09, type: "square", gain: 0.045 },
    { at: 0.18, freq: 784, len: 0.16, type: "square", gain: 0.045 },
  ],
  win: [
    { at: 0, freq: 523, len: 0.1, type: "square", gain: 0.05 },
    { at: 0.1, freq: 659, len: 0.1, type: "square", gain: 0.05 },
    { at: 0.2, freq: 784, len: 0.1, type: "square", gain: 0.05 },
    { at: 0.3, freq: 1046, len: 0.3, type: "square", gain: 0.05 },
  ],
};

export class Sound {
  private ctx: AudioContext | null = null;
  enabled = false;

  /** Call from a click or key handler (a user gesture) so the browser allows audio. */
  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) return;
    if (!this.ctx) {
      const Ctor = typeof window === "undefined" ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    }
    void this.ctx.resume?.();
  }

  play(name: SoundName) {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || ctx.state === "closed") return;
    const t0 = ctx.currentTime;
    for (const n of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, t0 + n.at);
      if (n.slideTo) osc.frequency.exponentialRampToValueAtTime(n.slideTo, t0 + n.at + n.len);
      gain.gain.setValueAtTime(n.gain, t0 + n.at);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + n.at);
      osc.stop(t0 + n.at + n.len + 0.02);
    }
  }

  close() {
    this.enabled = false;
    void this.ctx?.close();
    this.ctx = null;
  }
}
