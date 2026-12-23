// all sounds are made here, there are no audio files. Off until the visitor turns it on
let x = null, out, air, airGain;
function noise() {
  const b = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = x.createBufferSource();
  s.buffer = b;
  s.loop = true;
  return s;
}
export function toggle() {
  if (!x) {
    x = new AudioContext();
    out = x.createGain();
    out.gain.value = 0;
    const c = x.createDynamicsCompressor();
    out.connect(c).connect(x.destination);
    air = x.createBiquadFilter();
    air.type = "bandpass";
    air.Q.value = 0.8;
    airGain = x.createGain();
    airGain.gain.value = 0;
    const n = noise();
    n.connect(air).connect(airGain).connect(out);
    n.start();
    toggle.on = false;
  }
  x.resume();
  toggle.on = !toggle.on;
  out.gain.setTargetAtTime(toggle.on ? 0.7 : 0, x.currentTime, 0.05);
  return toggle.on;
}
const tone = (type, a, b, len, gain, at = 0) => {
  const t = x.currentTime + at, o = x.createOscillator(), g = x.createGain();
  o.type = type;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + len * 0.7);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 6e-3);
  g.gain.exponentialRampToValueAtTime(5e-4, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
};
const hiss = (from, to, len, gain) => {
  const t = x.currentTime, n = noise(), f = x.createBiquadFilter(), g = x.createGain();
  f.type = "lowpass";
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(5e-4, t + len);
  n.connect(f).connect(g).connect(out);
  n.start(t);
  n.stop(t + len);
};
export const hush = (away) => {
  if (x) away ? x.suspend() : x.resume();
};
export const rush = (v) => {
  if (x && toggle.on) {
    airGain.gain.setTargetAtTime(Math.min(0.32, v * 0.3), x.currentTime, 0.05);
    air.frequency.setTargetAtTime(260 + v * 1900, x.currentTime, 0.06);
  }
};
export const land = () => {
  if (x && toggle.on) {
    tone("sine", 128, 36, 0.75, 0.9);
    tone("triangle", 64, 31, 1.1, 0.35);
    hiss(5200, 160, 0.55, 0.32);
  }
};
export const poke = () => {
  if (x && toggle.on) {
    tone("square", 210, 70, 0.12, 0.16);
    hiss(3400, 500, 0.12, 0.25);
  }
};
export const prize = () => {
  if (x && toggle.on) [523.25, 783.99, 1046.5].forEach((f, i) => tone("sine", f, f * 1.001, 0.9, 0.22, i * 0.1));
};
