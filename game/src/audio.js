// Procedural ship sounds, synthesized with WebAudio: no audio files,
// no network. Everything starts on the first key or click.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function audioContext() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
  return ctx;
}

export function unlockAudio() {
  const ac = audioContext();
  if (ac && ac.state === 'suspended') ac.resume();
}

function burst(freqStart, freqEnd, seconds, gain, type) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), ac.currentTime + seconds);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

function noiseBurst(seconds, gain, filterFreq) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

export function playCannonBoom() {
  noiseBurst(0.7, 0.5, 320);
  burst(110, 34, 0.55, 0.35, 'sine');
}

export function playSplash() {
  noiseBurst(0.4, 0.22, 1400);
}

export function playHit() {
  noiseBurst(0.3, 0.4, 500);
  burst(180, 60, 0.25, 0.25, 'square');
}

export function playCoin() {
  burst(880, 1320, 0.12, 0.12, 'triangle');
  setTimeout(() => burst(1320, 1760, 0.14, 0.1, 'triangle'), 70);
}

export function playBell() {
  burst(660, 660, 0.5, 0.14, 'sine');
  burst(990, 990, 0.4, 0.07, 'sine');
}
