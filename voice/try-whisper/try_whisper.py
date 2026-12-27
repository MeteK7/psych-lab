"""Speak once and see what both Whisper models write (docs/conversation-guide-voice.md).

Everything stays on this computer: it listens on 127.0.0.1 only, keeps recordings in memory only, and logs no text.
Start it from anywhere, stop it with Ctrl+C:
  python voice/try-whisper/try_whisper.py [--no-browser]
"""
import json
import subprocess
import sys
import threading
import time
import urllib.request
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
LOCAL = HERE.parent / 'local'
PORT = 8150
MODELS = {'small': ('ggml-small-q8_0.bin', 8152), 'large': ('ggml-large-v3-turbo-q5_0.bin', 8153)}
HOSTS = {f'localhost:{PORT}', f'127.0.0.1:{PORT}'}
MAX_BODY = 50_000_000  # about 25 minutes of sound: a guard, not a limit on what a person says
one_at_a_time = threading.Lock()  # two models at once would slow each other down and spoil the times


def start(model: str, port: int) -> subprocess.Popen:
    exe = next((LOCAL / 'whisper').rglob('whisper-server.exe'))
    args = [exe, '-m', LOCAL / 'models' / 'whisper' / model, '--host', '127.0.0.1', '--port', str(port), '-t', '4']
    return subprocess.Popen([str(a) for a in args], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def wait_until_ready(process: subprocess.Popen, port: int) -> None:
    until = time.monotonic() + 120
    while time.monotonic() < until:
        if process.poll() is not None:
            break
        try:
            urllib.request.urlopen(f'http://127.0.0.1:{port}/', timeout=2).read()
            return
        except OSError:
            time.sleep(0.3)
    raise SystemExit("A Whisper model didn't start. Close some programs to free memory, then try again.")


def write_down(wav: bytes, port: int, lang: str) -> str:
    b = uuid.uuid4().hex
    fields = {'language': lang, 'response_format': 'json', 'temperature': '0'}
    body = b''.join(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
    body += f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode()
    body += wav + f'\r\n--{b}--\r\n'.encode()
    request = urllib.request.Request(f'http://127.0.0.1:{port}/inference', body, {'Content-Type': f'multipart/form-data; boundary={b}'})
    # Whisper breaks lines inside words; its own spaces are already there.
    return json.load(urllib.request.urlopen(request, timeout=1800))['text'].replace('\n', '').strip()


class Page(BaseHTTPRequestHandler):
    def log_message(self, *_):  # nothing is logged
        pass

    def send(self, status: int, body: bytes, kind: str = 'application/json') -> None:
        self.send_response(status)
        self.send_header('Content-Type', f'{kind}; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def ours(self) -> bool:
        origin = self.headers.get('Origin')
        return self.headers.get('Host') in HOSTS and (origin is None or origin.removeprefix('http://') in HOSTS)

    def do_GET(self):
        if self.ours() and self.path == '/':
            return self.send(200, (HERE / 'page.html').read_bytes(), 'text/html')
        self.send(404, b'{}')

    def do_POST(self):
        parts = self.path.strip('/').split('/')  # hear/<model>/<language>
        size = int(self.headers.get('Content-Length') or 0)
        if not self.ours() or len(parts) != 3 or parts[0] != 'hear' or parts[1] not in MODELS or parts[2] not in ('tr', 'en') or not 0 < size <= MAX_BODY:
            return self.send(400, b'{}')
        wav = self.rfile.read(size)
        try:
            with one_at_a_time:
                t = time.monotonic()
                text = write_down(wav, MODELS[parts[1]][1], parts[2])
            self.send(200, json.dumps({'text': text, 'seconds': round(time.monotonic() - t, 1)}).encode())
        except (OSError, ValueError, KeyError):
            self.send(502, b'{}')


class Server(ThreadingHTTPServer):
    allow_reuse_address = False  # on Windows, reusing would let a second copy start unnoticed
    daemon_threads = True


def main() -> None:
    try:
        server = Server(('127.0.0.1', PORT), Page)
    except OSError:
        raise SystemExit(f'It may already be running: open http://localhost:{PORT}')
    running = []
    try:
        print('Starting both Whisper models...', flush=True)
        for model, port in MODELS.values():
            running.append((start(model, port), port))
        for process, port in running:
            wait_until_ready(process, port)
        print(f'Ready: http://localhost:{PORT}  Stop it with Ctrl+C.', flush=True)
        if '--no-browser' not in sys.argv:
            webbrowser.open(f'http://localhost:{PORT}')
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        for process, _ in running:
            process.kill()


if __name__ == '__main__':
    main()
