#!/usr/bin/env python3
"""Local server for the portfolio.  Run:  python3 serve.py   then open http://localhost:8000
Serves the site, and lets /admin.html save changes into data.json and writing/*.md.
Binds to 127.0.0.1 only; saving is refused for any other Host."""
import base64, http.server, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
OK_PATH = re.compile(r'^writing/[a-z0-9][a-z0-9-]*\.md$')
OK_HOST = re.compile(r'^(localhost|127\.0\.0\.1)(:\d+)?$')

def atomic_write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(full))
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(text)
    os.replace(tmp, full)

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def reply(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path == '/api/ping':
            return self.reply(200, {'ok': True})
        super().do_GET()

    def publish(self):
        def git(*a):
            return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, timeout=90)
        try:
            if git('rev-parse', '--is-inside-work-tree').stdout.strip() != 'true':
                return self.reply(400, {'error': 'This folder is not a git repository yet. Put the site inside your hardik-thapar.github.io clone first.'})
            git('add', '-A', '--', '.')
            if git('diff', '--cached', '--quiet', '--', '.').returncode == 0:
                return self.reply(200, {'ok': True, 'message': 'Nothing new to publish.'})
            c = git('commit', '-m', 'Update site content', '--', '.')
            if c.returncode:
                return self.reply(500, {'error': (c.stderr or c.stdout).strip()[-400:]})
            p = git('push')
            if p.returncode:
                return self.reply(500, {'error': 'Committed, but push failed: ' + (p.stderr or p.stdout).strip()[-400:]})
            return self.reply(200, {'ok': True, 'message': 'Published. GitHub Pages updates in about a minute.'})
        except Exception as e:
            return self.reply(500, {'error': str(e)})

    def upload(self):
        try:
            body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
            base, ext = os.path.splitext(os.path.basename(body['name']).lower())
            assert ext in ('.jpg', '.jpeg', '.png', '.webp', '.gif'), 'Only jpg, png, webp or gif images'
            raw = base64.b64decode(body['data'])
            assert len(raw) <= 12 * 1024 * 1024, 'Image is over 12 MB'
            base = re.sub(r'[^a-z0-9]+', '-', base).strip('-') or 'image'
            d = os.path.join(ROOT, 'writing', 'img')
            os.makedirs(d, exist_ok=True)
            name, n = base + ext, 1
            while os.path.exists(os.path.join(d, name)):
                n += 1
                name = f'{base}-{n}{ext}'
            with open(os.path.join(d, name), 'wb') as f:
                f.write(raw)
            return self.reply(200, {'path': 'writing/img/' + name})
        except Exception as e:
            return self.reply(400, {'error': str(e)})

    def do_POST(self):
        if not OK_HOST.match(self.headers.get('Host', '')):
            return self.reply(403, {'error': 'local only'})
        if self.path == '/api/publish':
            return self.publish()
        if self.path == '/api/upload':
            return self.upload()
        if self.path != '/api/save':
            return self.reply(404, {'error': 'not found'})
        try:
            body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
            data, files, delete = body['data'], body.get('files', {}), body.get('delete', [])
            assert isinstance(data, dict) and 'profile' in data and 'writing' in data
            for p in list(files) + list(delete):
                assert OK_PATH.match(p), 'bad path ' + p
        except Exception as e:
            return self.reply(400, {'error': str(e)})
        cur = os.path.join(ROOT, 'data.json')
        if os.path.exists(cur):
            with open(cur, encoding='utf-8') as f:
                atomic_write('data.json.bak', f.read())
        for p, text in files.items():
            atomic_write(p, text)
        for p in delete:
            fp = os.path.join(ROOT, p)
            if os.path.exists(fp):
                os.remove(fp)
        atomic_write('data.json', json.dumps(data, indent=2, ensure_ascii=False) + '\n')
        self.reply(200, {'ok': True})

    def log_message(self, fmt, *args):
        if '/api/' in (args[0] if args else ''):
            super().log_message(fmt, *args)

if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print(f'Site   http://localhost:{PORT}\nAdmin  http://localhost:{PORT}/admin.html\nCtrl-C to stop')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
