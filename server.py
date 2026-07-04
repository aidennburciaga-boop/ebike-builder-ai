#!/usr/bin/env python3
"""E-Bike Builder AI — static site + public style leaderboard API.

GET  /api/leaderboard  -> JSON list of entries, best score first
POST /api/leaderboard  -> add {name, model, score, thumb}, returns updated list

Entries persist in leaderboard.json next to this file.
"""
import json
import os
import re
import threading
import time
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(ROOT, 'leaderboard.json')
DB_LOCK = threading.Lock()

MAX_ENTRIES = 50
MAX_BODY = 300_000  # thumbnail data URLs are small; cap request size
THUMB_RE = re.compile(r'^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$')


def lan_ip():
    """This machine's LAN address (no traffic is actually sent)."""
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return 'localhost'


def load_entries():
    try:
        with open(DB_PATH) as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except (OSError, ValueError):
        return []


def save_entries(entries):
    tmp = DB_PATH + '.tmp'
    with open(tmp, 'w') as f:
        json.dump(entries, f)
    os.replace(tmp, DB_PATH)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # Dev-friendly: never let browsers cache stale site files.
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/api/leaderboard':
            with DB_LOCK:
                self.send_json(load_entries())
        elif path == '/api/refs':
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            folder = qs.get('dir', ['refs'])[0]
            if folder not in ('refs', 'test_imgs'):
                self.send_error(400)
                return
            self.send_json(self.list_refs(folder))
        elif path == '/api/host':
            port = int(os.environ.get('PORT', 3131))
            self.send_json({'url': f'http://{lan_ip()}:{port}'})
        else:
            super().do_GET()

    @staticmethod
    def list_refs(folder='refs'):
        refs_dir = os.path.join(ROOT, folder)
        out = {}
        if os.path.isdir(refs_dir):
            for model in sorted(os.listdir(refs_dir)):
                mdir = os.path.join(refs_dir, model)
                if os.path.isdir(mdir):
                    out[model] = sorted(
                        f'/{folder}/{model}/{f}' for f in os.listdir(mdir)
                        if f.endswith(('.jpg', '.png'))
                    )
        return out

    def do_POST(self):
        path = self.path.split('?')[0]
        if path == '/api/embeddings':
            try:
                length = int(self.headers.get('Content-Length', 0))
                if not 0 < length <= 30_000_000:
                    raise ValueError('bad length')
                data = json.loads(self.rfile.read(length))
                if not isinstance(data, dict):
                    raise ValueError('bad payload')
                with open(os.path.join(ROOT, 'js', 'embeddings.json'), 'w') as f:
                    json.dump(data, f)
                self.send_json({'ok': True, 'models': len(data)})
            except (ValueError, KeyError, TypeError):
                self.send_error(400)
            return
        if path != '/api/leaderboard':
            self.send_error(404)
            return
        try:
            length = int(self.headers.get('Content-Length', 0))
            if not 0 < length <= MAX_BODY:
                raise ValueError('bad length')
            data = json.loads(self.rfile.read(length))

            name = str(data.get('name', '')).strip()[:24] or 'Anonymous'
            model = str(data.get('model', ''))[:48]
            score = max(0, min(100, int(data.get('score', 0))))
            thumb = str(data.get('thumb', ''))[:200_000]
            if thumb and not THUMB_RE.match(thumb):
                thumb = ''

            entry = {'name': name, 'model': model, 'score': score,
                     'thumb': thumb, 'ts': time.time()}
            with DB_LOCK:
                entries = load_entries()
                entries.append(entry)
                entries.sort(key=lambda e: (-e.get('score', 0), e.get('ts', 0)))
                entries = entries[:MAX_ENTRIES]
                save_entries(entries)
            self.send_json(entries)
        except (ValueError, KeyError, TypeError):
            self.send_error(400)

    def send_json(self, obj):
        body = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        pass  # keep server output quiet


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3131))
    print(f'E-Bike Builder AI serving on http://localhost:{port}')
    ThreadingHTTPServer(('', port), Handler).serve_forever()
