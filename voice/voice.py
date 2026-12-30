"""The Conversation Guide's voice (docs/conversation-guide-voice.md): speech to text with Whisper's small
model, Turkish speech with Supertonic, English speech with Kokoro, and Silero to tell when someone is
speaking.

It runs on this computer only and never uses the network: it listens on 127.0.0.1, answers only the
development server's own page, keeps sound and text in memory only, and logs neither. It knows nothing
about the Guide: the page sends it a recording and gets text, sends it a sentence and gets sound, or
sends it the last moment of sound and gets how likely it is that someone is speaking.

  voice/local/venv/Scripts/python.exe voice/voice.py       (stop it with Ctrl+C)
"""
import io
import json
import os
import re
import subprocess
import threading
import time
import urllib.request
import uuid
import wave
from collections import OrderedDict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

os.environ['HF_HUB_OFFLINE'] = '1'  # before Supertonic is imported: its files are already here

import numpy as np  # noqa: E402

LOCAL = Path(__file__).resolve().parent / 'local'
MODELS = LOCAL / 'models'
PORT = int(os.environ.get('VOICE_PORT', 8141))  # another port is only for trying out a second copy
WHISPER_PORT = PORT + 1
PAGES = ('http://localhost:4310', 'http://127.0.0.1:4310')
HOSTS = (f'127.0.0.1:{PORT}', f'localhost:{PORT}')
LANGUAGES = ('en', 'tr')
MAX_BODY = 200_000_000  # over an hour and a half of speech: a guard, not a limit on what a person says


def start_whisper() -> subprocess.Popen:
    exe = next((LOCAL / 'whisper').rglob('whisper-server.exe'))
    args = [exe, '-m', MODELS / 'whisper' / 'ggml-small-q8_0.bin', '--host', '127.0.0.1', '--port', WHISPER_PORT, '-t', 4]
    process = subprocess.Popen([str(a) for a in args], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    until = time.monotonic() + 120
    while process.poll() is None and time.monotonic() < until:
        try:
            urllib.request.urlopen(f'http://127.0.0.1:{WHISPER_PORT}/', timeout=2).read()
            return process
        except OSError:
            time.sleep(0.3)
    process.kill()
    raise SystemExit("Whisper didn't start. Close some programs to free memory, then try again.")


def spoken_words(text: str) -> str:
    """Whisper's text without its own line breaks, or '' when it only describes a sound, such as "(Müzik)"."""
    text = text.replace('\n', '').strip()
    return '' if not re.sub(r'\([^)]*\)|\[[^\]]*\]|\*[^*]*\*|[\W_]', '', text) else text


def hear(wav: bytes, lang: str) -> str:
    b = uuid.uuid4().hex
    fields = {'language': lang, 'response_format': 'json', 'temperature': '0'}
    body = b''.join(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
    body += f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode()
    body += wav + f'\r\n--{b}--\r\n'.encode()
    request = urllib.request.Request(f'http://127.0.0.1:{WHISPER_PORT}/inference', body, {'Content-Type': f'multipart/form-data; boundary={b}'})
    return spoken_words(json.load(urllib.request.urlopen(request, timeout=3600))['text'])


def loudness(samples: np.ndarray, rate: int) -> np.ndarray:
    """How loud each 0.01 s is."""
    step = rate // 100
    return np.sqrt((samples[: len(samples) // step * step].reshape(-1, step) ** 2).mean(axis=1))


def close_cut(samples: np.ndarray, rate: int, lang: str) -> np.ndarray:
    """A sentence with 0.05 s of silence before it and 0.125 s after it. The page plays sentences one after another,
    so this is the pause between them; the voices' own silence is up to 0.65 s at each end."""
    step = rate // 100
    loud = np.flatnonzero(loudness(samples, rate) > 0.004)
    if not loud.size:
        return samples
    first, last = max(0, loud[0] - 5) * step, (loud[-1] + 6) * step  # quiet first and last sounds stay
    pause = np.zeros(rate * 75 // 1000, samples.dtype)
    if lang == 'tr':
        return np.concatenate([samples[first:last], pause])
    # Kokoro leaves a low rumble after some sentences, as loud as a quiet last "t" or "p". It has almost no high
    # sounds and speech always does, so the words end where those end (-82 dB; the rumble stays below -84).
    high = np.flatnonzero(loudness(np.diff(samples, prepend=samples[:1]), rate) > 10 ** (-82 / 20))
    if high.size and high[-1] > loud[0]:
        last = (high[-1] + 6) * step
    kept = samples[first:last].copy()
    fade = min(3 * step, len(kept))
    kept[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2  # what's left of the rumble doesn't stop with a click
    return np.concatenate([kept, pause])


class Voices:
    def __init__(self) -> None:
        from kokoro_onnx import Kokoro
        from normalizer_tr import Normalizer
        from supertonic import TTS

        self.tr = TTS(model_dir=MODELS / 'supertonic', auto_download=False, intra_op_num_threads=4)
        self.man5 = self.tr.get_voice_style('M5')
        self.numbers = Normalizer()
        self.en = Kokoro(str(MODELS / 'kokoro' / 'kokoro-v1.0.onnx'), str(MODELS / 'kokoro' / 'voices-v1.0.bin'))
        self.lock = threading.Lock()  # one sentence at a time: two would slow each other down
        self.say('Merhaba.', 'tr')  # the first sentence is the slow one, so nobody has to wait for it
        self.say('Hello.', 'en')

    def turkish(self, text: str) -> str:
        """The text with its numbers and times in words, without signs Supertonic can't say: it refuses the whole
        sentence for one of them."""
        try:
            text = self.numbers.normalize(text, ambiguity_policy='fallback').normalized_text
        except Exception:  # better the text as it's written than no voice
            pass
        unknown = self.tr.model.text_processor.validate_text(text)[1]
        return text.translate({ord(c): ' ' for c in unknown})

    def say(self, text: str, lang: str) -> bytes:
        with self.lock:
            if lang == 'tr':
                # Each number is another reading of the same words. 5 was the clearest of five in the safety messages.
                np.random.seed(5)
                sound, _ = self.tr.synthesize(self.turkish(text), self.man5, speed=1.28, lang='tr')
                samples, rate = sound.squeeze(), self.tr.sample_rate
            else:
                text = re.sub('Türkiye', 'Turkeeya', text, flags=re.I)  # as it's said: Kokoro says "Türkiye" so that nobody would know it
                samples, rate = self.en.create(text, voice='am_onyx', speed=1.2, lang='en-us')
        samples = close_cut(samples, rate, lang)
        out = io.BytesIO()
        with wave.open(out, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(rate)
            w.writeframes((np.clip(samples, -1, 1) * 32767).astype('<i2').tobytes())
        return out.getvalue()


class Ears:
    """Silero: for each 32 ms of sound, how likely it is that someone is speaking. It holds no sound, only
    Silero's own short memory of each stream."""

    WINDOW = 512
    STREAMS = 4  # a page has one; the oldest is forgotten

    def __init__(self) -> None:
        import onnxruntime as ort

        options = ort.SessionOptions()
        options.intra_op_num_threads = options.inter_op_num_threads = 1
        self.model = ort.InferenceSession(str(MODELS / 'silero' / 'silero_vad.onnx'), options, providers=['CPUExecutionProvider'])
        self.streams: OrderedDict[str, tuple[np.ndarray, np.ndarray]] = OrderedDict()
        self.lock = threading.Lock()

    def speech(self, stream: str, pcm: bytes) -> list[float]:
        sound = np.frombuffer(pcm, '<i2').astype(np.float32) / 32768
        with self.lock:
            state, before = self.streams.pop(stream, (np.zeros((2, 1, 128), np.float32), np.zeros(64, np.float32)))
            likely = []
            for window in sound.reshape(-1, self.WINDOW):
                p, state = self.model.run(None, {'input': np.concatenate([before, window])[None], 'state': state, 'sr': np.array(16_000, np.int64)})
                before = window[-64:]
                likely.append(round(float(p[0, 0]), 3))
            self.streams[stream] = (state, before)
            while len(self.streams) > self.STREAMS:
                self.streams.popitem(last=False)
        return likely


class Server(ThreadingHTTPServer):
    allow_reuse_address = False  # on Windows, reusing would let a second copy start unnoticed
    daemon_threads = True
    voices: Voices
    ears: Ears


class Handler(BaseHTTPRequestHandler):
    server: Server
    protocol_version = 'HTTP/1.1'  # one connection for the many small pieces of a conversation

    def log_message(self, *_) -> None:  # nothing is logged
        pass

    def reply(self, status: int, body: bytes = b'{}', kind: str = 'application/json') -> None:
        origin = self.headers.get('Origin', '')
        try:
            self.send_response(status)
            self.send_header('Content-Type', kind)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            if status >= 400:  # what was sent may not have been read
                self.send_header('Connection', 'close')
                self.close_connection = True
            if origin in PAGES:
                for k, v in (('Origin', origin), ('Methods', 'GET, POST'), ('Headers', 'Content-Type'), ('Max-Age', '600')):
                    self.send_header(f'Access-Control-Allow-{k}', v)
                self.send_header('Vary', 'Origin')
            self.end_headers()
            self.wfile.write(body)
        except OSError:  # the person stopped or left
            pass

    def allowed(self) -> bool:
        return self.headers.get('Origin') in PAGES and self.headers.get('Host') in HOSTS

    def do_OPTIONS(self) -> None:
        self.reply(200 if self.allowed() else 403)

    def do_GET(self) -> None:
        if not self.allowed():
            return self.reply(403)
        self.reply(*((200, b'{"ok":true}') if self.path == '/health' else (404,)))

    def do_POST(self) -> None:
        if not self.allowed():
            return self.reply(403)
        what, _, lang = self.path.strip('/').partition('/')
        if what == 'listen':
            return self.listen(lang)
        size = int(self.headers.get('Content-Length') or 0)
        if what not in ('hear', 'say') or lang not in LANGUAGES or not 0 < size <= MAX_BODY:
            return self.reply(400)
        try:
            body = self.rfile.read(size)
            if what == 'hear':
                return self.reply(200, json.dumps({'text': hear(body, lang)}).encode())
            text = json.loads(body)['text']
            if not isinstance(text, str) or not re.search(r'\w', text):
                return self.reply(400)
            self.reply(200, self.server.voices.say(text, lang), 'audio/wav')
        except Exception as e:  # the page says that voice failed; only the kind of error is shown here, never the text
            print(f'{what} failed: {type(e).__name__}', flush=True)
            self.reply(500)

    def listen(self, stream: str) -> None:
        size = int(self.headers.get('Content-Length') or 0)
        if not re.fullmatch(r'[\w-]{1,40}', stream) or not 0 < size <= 2_000_000 or size % (Ears.WINDOW * 2):
            return self.reply(400)
        self.reply(200, json.dumps({'speech': self.server.ears.speech(stream, self.rfile.read(size))}).encode())


def main() -> None:
    try:
        # Listening from the start: the page's first question waits here until everything is ready.
        server = Server(('127.0.0.1', PORT), Handler)
    except OSError:
        raise SystemExit('The voice program is already running.')
    whisper = None
    try:
        print('Starting the voice program. This takes up to a minute.', flush=True)
        whisper = start_whisper()
        server.ears = Ears()
        server.voices = Voices()
        print('Ready. It keeps nothing and logs no text. Stop it with Ctrl+C.', flush=True)
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        if whisper:
            whisper.kill()


if __name__ == '__main__':
    main()
