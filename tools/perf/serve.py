"""Local HTTPS server that impersonates knovay.com and its subdomains (by Host header) from local folders.
Chrome is pointed at it with --host-resolver-rules, so absolute production URLs work unchanged.
Text responses are gzip-compressed (as GitHub Pages does) so transfer sizes are realistic."""
import http.server, ssl, json, os, sys, gzip, mimetypes, threading, socketserver
CONF = json.load(open(sys.argv[1]))   # {"knovay.com": "/path", ...}; relative paths are relative to this script's folder
CONF = {h: os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', v)) if not os.path.isabs(v) else v for h, v in CONF.items()}
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8443
TEXT = ('text/', 'application/javascript', 'application/json', 'image/svg+xml', 'application/xml')
mimetypes.add_type('application/javascript', '.js'); mimetypes.add_type('image/webp', '.webp'); mimetypes.add_type('application/manifest+json','.webmanifest')
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        host = (self.headers.get('Host') or '').split(':')[0]
        root = CONF.get(host)
        if not root: return self.send_error(404)
        path = self.path.split('?')[0].split('#')[0]
        from urllib.parse import unquote
        path = unquote(path)
        fp = os.path.normpath(os.path.join(root, path.lstrip('/')))
        if not fp.startswith(os.path.normpath(root)): return self.send_error(403)
        if os.path.isdir(fp):
            if not path.endswith('/'):
                self.send_response(301); self.send_header('Location', path + '/'); self.send_header('Content-Length','0'); self.end_headers(); return
            fp = os.path.join(fp, 'index.html')
        if not os.path.isfile(fp):
            nf = os.path.join(root, '404.html')
            body = open(nf,'rb').read() if os.path.isfile(nf) else b'Not found'
            self.send_response(404); self.send_header('Content-Type','text/html; charset=utf-8'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body); return
        ctype = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
        body = open(fp, 'rb').read()
        self.send_response(200)
        self.send_header('Content-Type', ctype + ('; charset=utf-8' if ctype.startswith('text/') or ctype=='application/javascript' else ''))
        self.send_header('Cache-Control', 'max-age=600')
        if ctype.startswith(TEXT) and 'gzip' in (self.headers.get('Accept-Encoding') or ''):
            body = gzip.compress(body, 6); self.send_header('Content-Encoding', 'gzip'); self.send_header('Vary','Accept-Encoding')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers(); self.wfile.write(body)
    do_HEAD = do_GET
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
srv = S(('127.0.0.1', PORT), H)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); d=os.path.dirname(os.path.abspath(__file__))
cert, key = os.path.join(d, 'certs/cert.pem'), os.path.join(d, 'certs/key.pem')
if not os.path.exists(cert):  # self-signed certificate for knovay.com and *.knovay.com, created on first run
    import subprocess; os.makedirs(os.path.dirname(cert), exist_ok=True)
    subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30', '-subj', '/CN=knovay.local', '-addext', 'subjectAltName=DNS:knovay.com,DNS:*.knovay.com'], check=True, capture_output=True)
ctx.load_cert_chain(cert, key)
srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
print('serving', PORT, flush=True); srv.serve_forever()
