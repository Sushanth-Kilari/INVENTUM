"""Original soundtrack and sound effects for the INVENTUM film, synthesised from scratch (no samples, no
third-party recordings). Cut points and click sounds come from timeline.json and the capture event logs.

    python src/audio.py            writes assets/soundtrack.wav
"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
TL = json.loads((ROOT / 'src/timeline.json').read_text(encoding='utf-8'))
SR = 48000
DUR = TL['duration']
N = int(SR * DUR)
BEAT = 60 / TL['bpm']
BAR = BEAT * 4
rng = np.random.default_rng(7)

A = TL['audio']
music = np.zeros((2, N))
fx = np.zeros((2, N))
send = np.zeros((2, N))  # goes to the reverb


def hz(note):  # midi note number
    return 440.0 * 2 ** ((note - 69) / 12)


def t_(sec):
    return np.arange(int(sec * SR)) / SR


def put(bus, sig, at, gain=1.0, pan=0.0, verb=0.0):
    i = int(at * SR)
    if i >= N:
        return
    if sig.ndim == 1:
        sig = np.stack([sig * np.cos((pan + 1) * np.pi / 4), sig * np.sin((pan + 1) * np.pi / 4)])
    n = min(sig.shape[1], N - i)
    bus[:, i:i + n] += sig[:, :n] * gain
    if verb:
        send[:, i:i + n] += sig[:, :n] * gain * verb


def env(n, a=0.01, r=0.2, curve=2.0):
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr) ** curve
    return e


def lowpass(x, cut, order=2):
    n = x.shape[-1]
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / cut) ** (2 * order)) ** 0.5, n)


def highpass(x, cut, order=2):
    n = x.shape[-1]
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = 1e-6
    return np.fft.irfft(np.fft.rfft(x) / (1 + (cut / f) ** (2 * order)) ** 0.5, n)


def saw(freq, sec, harmonics=14):
    t = t_(sec)
    out = np.zeros_like(t)
    for k in range(1, harmonics + 1):
        if freq * k > 9000:
            break
        out += np.sin(2 * np.pi * freq * k * t + k) / k
    return out


# ── instruments ──
def pad(notes, sec, cut=1400):
    out = np.zeros((2, int(sec * SR)))
    for n in notes:
        for side, det in ((0, -0.07), (1, 0.07)):
            out[side] += saw(hz(n + det), sec) + 0.6 * saw(hz(n - det * 0.6), sec)
    return lowpass(out, cut) * env(out.shape[1], a=0.9, r=1.1, curve=1.5) / (len(notes) * 2.2)


def pluck(note, sec=0.5, bright=1.0):
    t = t_(sec)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t + 1.6 * bright * np.exp(-t * 18) * np.sin(2 * np.pi * f * 2 * t))
    return s * np.exp(-t * 7.5) * env(len(t), a=0.004, r=0.08)


def bell(note, sec=2.4):
    t = t_(sec)
    f = hz(note)
    s = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 2.2), (2.76, 0.35, 4.5), (5.4, 0.12, 7)))
    return s * env(len(t), a=0.003, r=0.3)


def bass(note, sec):
    t = t_(sec)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) + 0.28 * np.sin(2 * np.pi * 2 * f * t) + 0.1 * saw(f, sec, 6)
    return s * env(len(t), a=0.01, r=0.09)


def kick():
    t = t_(0.45)
    f = 44 + 90 * np.exp(-t * 32)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * env(len(t), a=0.002, r=0.05)


def hat(sec=0.07):
    n = int(sec * SR)
    return highpass(rng.standard_normal(n), 7500) * np.exp(-t_(sec) * 70)


def clap():
    n = int(0.25 * SR)
    t = t_(0.25)
    x = lowpass(highpass(rng.standard_normal(n), 900), 5200)
    return x * (np.exp(-t * 24) + 0.6 * np.exp(-((t - 0.012) ** 2) / 1e-5))


# ── effects ──
def whoosh(sec=0.55, up=True):
    n = int(sec * SR)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    hop = 960
    win = np.hanning(hop * 2)
    for i in range(0, n - hop * 2, hop):
        p = i / n
        c = 300 + 5200 * (p if up else 1 - p) ** 2
        out[i:i + hop * 2] += lowpass(highpass(x[i:i + hop * 2], c * 0.6), c * 1.5) * win
    shape = np.sin(np.pi * np.linspace(0, 1, n) ** 1.4) ** 2
    return out * shape


def impact():
    t = t_(3.2)
    f = 32 + 70 * np.exp(-t * 7)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5)
    crack = lowpass(rng.standard_normal(len(t)), 2400) * np.exp(-t * 9) * 0.7
    return (sub + crack) * env(len(t), a=0.002, r=0.4)


def riser(sec):
    n = int(sec * SR)
    t = t_(sec)
    p = t / sec
    air = highpass(rng.standard_normal(n), 1800) * p ** 3 * 0.5
    tone = np.sin(2 * np.pi * np.cumsum(hz(50) * 2 ** (p * 2)) / SR) * p ** 2 * 0.35
    return (air + tone) * env(n, a=0.05, r=0.02)


def tick():
    t = t_(0.09)
    return (np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 120) + 0.5 * np.sin(2 * np.pi * 5100 * t) * np.exp(-t * 200))


def mech(sec=0.3):
    """a short run of soft relay clicks: the 'mechanical' texture on a transition"""
    out = np.zeros(int(sec * SR))
    for k in range(6):
        i = int(k * sec / 7 * SR)
        c = highpass(rng.standard_normal(700), 2500) * np.exp(-np.arange(700) / 90)
        out[i:i + 700] += c * (0.5 + k / 10)
    return out


# ── the score: D minor, i - VI - III - VII, two bars each ──
CHORDS = [[50, 57, 64, 65], [46, 53, 62, 65], [53, 57, 60, 64], [48, 55, 62, 64]]
ROOTS = [38, 34, 41, 36]
ARP = [[62, 65, 69, 76], [58, 62, 65, 74], [60, 65, 69, 72], [60, 64, 67, 74]]

# 0-7.5  the unknown: a low drone, a heartbeat, a lonely signal
drone = lowpass(saw(hz(26), 9) + saw(hz(26.06), 9) + 0.5 * saw(hz(33), 9), 260)
put(music, drone * env(len(drone), a=3.5, r=1.6), 0, 0.13, verb=0.15)
for at, note in ((TL['cues']['signal'], 86), (2.5, 81), (4.375, 84), (6.25, 88)):
    put(music, bell(note), at, 0.11, pan=rng.uniform(-0.4, 0.4), verb=1.1)
for bar in range(3):
    for off, g in ((0, 0.5), (0.34, 0.3)):
        put(music, kick(), bar * BAR + off + 0.02, g * (0.5 + bar * 0.2), verb=0.2)
put(fx, whoosh(2.0), 0.2, 0.10, verb=0.6)

# 7.5-12.5  the reveal builds
for i, bar in enumerate((3, 4)):
    put(music, pad(CHORDS[i], BAR + 0.6, 700 + i * 500), bar * BAR, 0.34, verb=0.35)
    put(music, bass(ROOTS[i], BAR), bar * BAR, 0.2)
    for b in range(4):
        put(music, kick(), bar * BAR + b * BEAT, 0.3 + 0.08 * b * (i + 1) / 2)
    for k in range(8):
        put(music, pluck(ARP[i][k % 4] + 12, 0.4, 0.4), bar * BAR + k * BEAT / 2, 0.035 + k * 0.004, pan=(-1) ** k * 0.5, verb=0.7)
for at in TL['cues']['verbs']:
    put(fx, kick(), at, 0.55, verb=0.5)
    put(fx, mech(), at - 0.14, 0.16, verb=0.3)
put(fx, riser(2.5), TL['cues']['reveal'] - 2.5, 0.42, verb=0.3)

# 12.5  the name
put(fx, impact(), TL['cues']['reveal'], 0.85, verb=0.35)
put(music, pad([38, 50, 57, 62, 65, 69], BAR * 1.2, 2600), TL['cues']['reveal'], 0.5, verb=0.6)
for k, note in enumerate((74, 81, 86)):
    put(music, bell(note), TL['cues']['reveal'] + k * 0.16, 0.12, pan=(k - 1) * 0.5, verb=0.9)

# 15-67.5  the tour: rhythm grows, eases for the content, returns for the phone
kicks = []
for bar in range(6, 27):
    i = ((bar - 6) // 2) % 4
    level = 'open' if bar < 11 else 'full' if bar < 17 else 'calm' if bar < 22 else 'full'
    at = bar * BAR
    put(music, pad(CHORDS[i], BAR + 0.5, 1100 if level == 'calm' else 1700), at, 0.28 if level == 'full' else 0.32, verb=0.3)
    beats = (0, 2) if level in ('open', 'calm') else (0, 1, 2, 3)
    for b in beats:
        put(music, kick(), at + b * BEAT, 0.42 if level == 'full' else 0.32)
        kicks.append(at + b * BEAT)
    for k in range(8):
        if level != 'calm' or k % 2 == 0:
            put(music, bass(ROOTS[i] + (12 if k in (3, 7) else 0), BEAT * 0.42), at + k * BEAT / 2, 0.2 if level == 'full' else 0.14)
    if level != 'open' or bar >= 8:
        for k in range(8):
            put(music, hat(0.05 if k % 2 == 0 else 0.09), at + k * BEAT / 2 + 0.004, 0.035 if level == 'calm' else 0.06 + 0.03 * (k % 2), pan=0.25)
    if level == 'full':
        put(music, clap(), at + BEAT, 0.14, verb=0.5)
        put(music, clap(), at + 3 * BEAT, 0.14, verb=0.5)
        for k in range(16):
            put(music, hat(0.03), at + k * BEAT / 4, 0.02, pan=-0.35)
    pattern = (0, 1, 2, 3, 2, 1, 2, 3)
    for k in range(8):
        note = ARP[i][pattern[k]] + (12 if level == 'full' and k % 4 == 3 else 0)
        s = pluck(note, 0.55, 0.9 if level == 'full' else 0.5)
        g = 0.085 if level == 'full' else 0.065
        put(music, s, at + k * BEAT / 2, g, pan=np.sin(bar + k) * 0.6, verb=0.45)
        put(music, s, at + k * BEAT / 2 + BEAT * 0.75, g * 0.35, pan=-np.sin(bar + k) * 0.7, verb=0.5)

# a simple bell motif over the content and the phone sections
MOTIF = [(0, 81), (1.5, 77), (2, 76), (4, 74), (6, 76), (6.5, 77)]
for start in (17, 19, 22, 24):
    for beat, note in MOTIF:
        put(music, bell(note, 1.8), start * BAR + beat * BEAT, 0.055, pan=0.15, verb=0.9)

# 67.5-75  breathe
for k, bar in enumerate((27, 28, 29)):
    put(music, pad(CHORDS[(0, 1, 3)[k]] + [CHORDS[(0, 1, 3)[k]][0] + 24], BAR + 1.2, 900 + 500 * k), bar * BAR, 0.4, verb=0.6)
    put(music, bass(ROOTS[(0, 1, 3)[k]], BAR), bar * BAR, 0.16)
for at, note in zip(TL['cues']['identity'], (81, 84)):
    put(music, bell(note), at, 0.14, verb=1.0)
    put(fx, kick(), at, 0.4, verb=0.8)
put(fx, riser(1.875), TL['cues']['end'] - 1.875, 0.3, verb=0.3)

# 75-80  resolve (to D major) and ring out
put(fx, impact(), TL['cues']['end'], 0.6, verb=0.45)
put(music, pad([38, 50, 57, 62, 66, 69], 5.0, 2200), TL['cues']['end'], 0.55, verb=0.7)
for k, note in enumerate((74, 78, 81, 86)):
    put(music, bell(note, 3.5), TL['cues']['end'] + 0.15 + k * 0.22, 0.11, pan=(k - 1.5) * 0.4, verb=1.0)

# ── transitions, and a soft tick on every real click or tap in the footage ──
for c in TL['clips']:
    big = c['enter'] in ('portal', 'morph')
    put(fx, whoosh(0.9 if big else 0.5), c['start'] - (0.55 if big else 0.32), 0.2 if big else 0.13, pan=-0.2 if c['start'] % 5 else 0.2, verb=0.25)
    if c['enter'] in ('whip', 'slide'):
        put(fx, mech(0.22), c['start'] - 0.08, 0.10, verb=0.2)
    if c['enter'] in ('portal', 'morph'):
        put(fx, kick(), c['start'], 0.5, verb=0.6)
put(fx, whoosh(1.2, up=False), 67.3, 0.18, verb=0.4)

logs = {}
for name in ('land', 'phone'):
    p = ROOT / f'captures/{name}.events.json'
    if p.exists():
        logs.update(json.loads(p.read_text()))
for c in TL['clips']:
    for e in logs.get(c['shot'], []):
        at = c['start'] + e['t'] - c['in']
        if c['start'] <= at < c['end']:
            put(fx, tick(), at, 0.22 * A['taps'], pan=(e['x'] - 0.5) * 0.8, verb=0.25)

# the pads and bass breathe around each kick
duck = np.ones(N)
dip = 1 - 0.28 * np.exp(-t_(0.4) * 11)
for k in kicks:
    i = int(k * SR) + int(0.012 * SR)
    n = min(len(dip), N - i)
    duck[i:i + n] = np.minimum(duck[i:i + n], dip[:n])
music *= 0.35 + 0.65 * duck

# reverb: a decaying noise tail, different in each ear
ir_t = t_(2.6)
ir = np.stack([lowpass(rng.standard_normal(len(ir_t)), 6000) * np.exp(-ir_t * 2.5) for _ in range(2)])
ir[:, :int(0.018 * SR)] = 0
ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
size = 1 << int(np.ceil(np.log2(N + ir.shape[1])))
wet = np.fft.irfft(np.fft.rfft(send, size) * np.fft.rfft(ir, size), size)[:, :N]

mix = music * A['music'] + fx * A['effects'] + highpass(wet, 180) * 0.32
mix = highpass(mix, 28)
mix /= np.percentile(np.abs(mix), 99.9) + 1e-9
mix = np.tanh(mix * 0.9) * 0.89
fade_in, fade_out = int(0.05 * SR), int(1.3 * SR)
mix[:, :fade_in] *= np.linspace(0, 1, fade_in)
mix[:, -fade_out:] *= np.linspace(1, 0, fade_out) ** 1.6

raw = ROOT / 'assets/_mix.wav'
out = ROOT / 'assets/soundtrack.wav'
with wave.open(str(raw), 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype('<i2').tobytes())
# even loudness for phones and social apps, with headroom so nothing clips after AAC encoding
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(raw), '-af', f"loudnorm=I={A['loudness']}:TP=-1.5:LRA=11", '-ar', str(SR), str(out)], check=True)
raw.unlink()
print('wrote', out)
