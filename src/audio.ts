/** Optional room tone. Stays silent until the operator asks for it. */
export class RoomTone {
  private ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  enabled = false;

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) this.ensure();
    if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(this.enabled ? 0.03 : 0, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  setMotion(ips: number, rewind: boolean): void {
    if (!this.enabled || !this.filter || !this.gain || !this.ctx) return;
    const moving = Math.abs(ips) > 1;
    const freq = rewind ? 720 : 180 + Math.min(380, Math.abs(ips) * 0.4);
    this.filter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.08);
    this.gain.gain.setTargetAtTime(moving ? 0.04 : 0.01, this.ctx.currentTime, 0.08);
  }

  private ensure(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.6;
    filter.frequency.value = 240;
    const gain = ctx.createGain();
    gain.gain.value = 0.03;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    this.ctx = ctx;
    this.filter = filter;
    this.gain = gain;
  }
}
