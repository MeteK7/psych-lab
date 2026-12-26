"""Makes the audio of the Lab prototype 'The same minute, twice' (Windows, ffmpeg, numpy, scipy). Offline and free.

    python web/scripts/same-minute/build.py

dinner.json holds the words. Each seat becomes one mono file as long as the whole minute, and the room (rain and
cutlery) one stereo file, in web/public/lab/same-minute/<language>/, with lines.json: who says what, and when.
The page places the seats around the listener.

To use a recorded voice instead of a computer voice, save the line as recorded/<language>-<conversation>-<number>.wav
beside this file (numbered from 0, as in dinner.json) and run this again.
"""
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'public' / 'lab' / 'same-minute'
RATE = 24_000
SEATS = 'abcde'
# Few voices come with Windows, so the seats are told apart by a change of pitch as well.
PITCH = {
    'en': {'a': 1.0, 'b': 1.05, 'c': 0.9, 'd': 1.0, 'e': 1.13},
    'tr': {'a': 1.28, 'b': 1.02, 'c': 0.86, 'd': 0.94, 'e': 1.17},
}


def run(*args):
    subprocess.run([str(a) for a in args], check=True)


def ffmpeg(*args):
    run('ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *args)


def speech(path, pitch):
    """One line: its pitch changed, silence at both ends cut, every line about equally loud."""
    change = f'aresample=48000,asetrate={round(48000 * pitch)},atempo={1 / pitch:.4f},aresample={RATE}'
    made = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-af', change, '-f', 's16le', '-'], check=True, stdout=subprocess.PIPE)
    x = np.frombuffer(made.stdout, np.int16) / 32768
    loud = np.flatnonzero(np.abs(x) > 0.01)
    x = x[max(0, loud[0] - 240):loud[-1] + 960]
    frames = x[:len(x) // 480 * 480].reshape(-1, 480)
    level = np.sqrt((frames ** 2).mean(axis=1))
    x = x * 0.09 / np.sqrt((level[level > 0.02] ** 2).mean())
    fade = np.linspace(0, 1, 120)
    x[:120] *= fade
    x[-120:] *= fade[::-1]
    return x


def room(seconds):
    """Rain behind a window, and cutlery here and there. The same every time it is made."""
    rng = np.random.default_rng(7)
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    for ch in range(2):
        noise = rng.standard_normal(n)
        soft = sosfilt(butter(2, [250, 3800], 'bandpass', fs=RATE, output='sos'), noise)
        out[:, ch] = soft * 0.015 * (1 + 0.25 * np.sin(2 * np.pi * t / 11 + ch))
        for at in rng.uniform(0, seconds - 0.1, int(seconds * 7)):  # single drops
            i, m = int(at * RATE), 500
            out[i:i + m, ch] += rng.uniform(0.002, 0.008) * np.sin(2 * np.pi * rng.uniform(900, 2600) * np.arange(m) / RATE) * np.exp(-np.arange(m) / 70)
    at = 1.0
    while at < seconds - 1.5:
        side, base = rng.uniform(0.15, 0.85), rng.uniform(2300, 4200)
        for hit in range(rng.integers(1, 4)):
            i, m = int((at + hit * rng.uniform(0.09, 0.2)) * RATE), int(0.35 * RATE)
            s = np.arange(m) / RATE
            clink = sum(np.sin(2 * np.pi * base * k * s) * np.exp(-s * d) * a for k, d, a in ((1, 22, 1), (1.51, 30, 0.6), (2.37, 45, 0.35)))
            out[i:i + m] += (clink * rng.uniform(0.008, 0.022))[:, None] * np.sqrt([1 - side, side])
        at += rng.uniform(1.6, 4.5)
    return out


def write(path, x, bitrate, tmp):
    wav = tmp / 'out.wav'
    wavfile.write(wav, RATE, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    ffmpeg('-i', wav, '-map_metadata', -1, '-b:a', bitrate, path)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    scene = json.loads((HERE / 'dinner.json').read_text(encoding='utf-8'))
    with tempfile.TemporaryDirectory() as d, ThreadPoolExecutor(4) as several:
        tmp = Path(d)
        run('powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', HERE / 'speak.ps1', '-Script', HERE / 'dinner.json', '-Out', tmp)
        for lang in ('en', 'tr'):
            placed = []
            for part in ('left', 'right', 'across'):
                at = scene[lang][part]['from']
                lines = scene[lang][part]['lines']
                names = [f'{lang}-{part}-{i}.wav' for i in range(len(lines))]
                recorded = [HERE / 'recorded' / name for name in names]
                spoken = several.map(speech, [r if r.exists() else tmp / n for r, n in zip(recorded, names)], [1 if r.exists() else PITCH[lang][line[0]] for r, line in zip(recorded, lines)])
                for (seat, gap, text), x in zip(lines, spoken):
                    at += gap
                    placed.append((at, seat, text, x))
                    at += len(x) / RATE
                print(f'{lang} {part}: ends at {at:.1f} s')
            seconds = round(max(s + len(x) / RATE for s, _, _, x in placed) + 3, 2)
            out = OUT / lang
            out.mkdir(parents=True, exist_ok=True)
            for seat in SEATS:
                track = np.zeros(int(seconds * RATE))
                for s, who, _, x in placed:
                    if who == seat:
                        track[int(s * RATE):int(s * RATE) + len(x)] += x
                write(out / f'{seat}.mp3', track, '48k', tmp)
            write(out / 'room.mp3', room(seconds), '64k', tmp)
            lines = [{'at': round(s, 1), 'seat': who, 'text': text} for s, who, text, _ in sorted(placed, key=lambda p: p[0])]
            (out / 'lines.json').write_text(json.dumps({'seconds': seconds, 'lines': lines}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
            # How often two or more people speak at the same time.
            busy = np.zeros((3, int(seconds * 100)))
            for s, who, _, x in placed:
                busy[0 if who in 'ab' else 1 if who in 'de' else 2, int(s * 100):int((s + len(x) / RATE) * 100)] = 1
            print(f'{lang}: {seconds} s; {(busy.sum(axis=0) >= 2).mean():.0%} of it with two or more people speaking')


main()
