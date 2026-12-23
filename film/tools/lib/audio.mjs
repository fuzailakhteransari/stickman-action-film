// Small audio helpers for the tools: decode, filter, measure, write. Everything is 48 kHz.
import fs from 'node:fs'; import { run } from './run.mjs';
export const SR = 48000, db = d => 10 ** (d / 20);
/** decoded file as { ch: number of channels, n: samples, x: interleaved Float32Array } */
export async function decode(file, ch = 1) { const { out } = await run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:a:0', '-f', 'f32le', '-ac', String(ch), '-ar', String(SR), 'pipe:1']); const x = new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + (out.length & ~3))); return { ch, n: Math.floor(x.length / ch), x }; }
/** second-order filter over one channel; b and a are divided by a0 */
export function biquad(x, [b0, b1, b2], [a1, a2]) { const y = new Float64Array(x.length); let p = 0, q = 0; for (let i = 0; i < x.length; i++) { const v = x[i], w = b0 * v + p; p = b1 * v - a1 * w + q; q = b2 * v - a2 * w; y[i] = w; } return y; }
export function pass(x, kind, f, q = .7) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, k = kind === 'highpass' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [(1 - c) / 2, 1 - c, (1 - c) / 2]; return biquad(x, k.map(v => v / a0), [-2 * c / a0, (1 - al) / a0]); }
/** loudness as the ear weighs it (ITU-R BS.1770 filter at 48 kHz) */
export const weigh = x => biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, .73248077421585]), [1, -2, 1], [-1.99004745483398, .99007225036621]);
const top = (x, n = SR / 10) => { let e = 0, m = 0; for (let i = 0; i < x.length; i++) { e += x[i] * x[i]; if (i >= n) e -= x[i - n] * x[i - n]; if (e > m) m = e; } return 10 * Math.log10(m / n + 1e-12); };
/** loudness of a sound effect: its loudest tenth of a second. Sub bass counts by plain level minus 5 dB, the ear filter would hide it. */
export const loudest = x => +Math.max(top(weigh(x)), top(x) - 5).toFixed(1);
/** 16-bit WAV from interleaved samples */
export function writeWav(file, x, ch) { const n = x.length * 2, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * ch * 2, 28); b.writeUInt16LE(ch * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); fs.writeFileSync(file, b); }
