/** 한 번 울리고 사라지는 음 하나. 시작 높이에서 끝 높이로 미끄러지고 세기는 잦아든다 */
export function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  o: { type?: OscillatorType; from: number; to?: number; glide?: number; gain: number; attack?: number; decay: number },
): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from, at);
  if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(o.to, at + (o.glide ?? o.decay));
  const attack = o.attack ?? 0.004;
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(o.gain, at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + o.decay);
  osc.connect(amp).connect(out);
  osc.start(at);
  osc.stop(at + attack + o.decay + 0.02);
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseCache.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buffer);
  }
  return buffer;
}

/** 걸러 낸 잡음 한 줌. 부딪치는 순간의 거친 소리를 만든다 */
export function noise(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  o: { kind: BiquadFilterType; from: number; to?: number; q?: number; glide?: number; gain: number; attack?: number; decay: number; swell?: boolean },
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = o.kind;
  filter.Q.value = o.q ?? 0.8;
  filter.frequency.setValueAtTime(o.from, at);
  if (o.to !== undefined) filter.frequency.exponentialRampToValueAtTime(o.to, at + (o.glide ?? o.decay));
  const amp = ctx.createGain();
  const attack = o.attack ?? 0.002;
  amp.gain.setValueAtTime(0.0001, at);
  if (o.swell) {
    // 바람은 지나가는 동안 음량이 남아 있어야 방향과 음높이의 변화가 들린다.
    amp.gain.linearRampToValueAtTime(o.gain, at + attack);
    amp.gain.exponentialRampToValueAtTime(o.gain * .19, at + attack + o.decay * .48);
  } else {
    amp.gain.exponentialRampToValueAtTime(o.gain, at + attack);
  }
  amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + o.decay);
  src.connect(filter).connect(amp).connect(out);
  src.start(at);
  src.stop(at + attack + o.decay + 0.02);
}
