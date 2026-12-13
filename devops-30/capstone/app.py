"""Small local teaching service. Not an internet-facing server."""
import json
import os
import re
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Never log raw paths, query strings, cookies or headers.
        return

    def do_GET(self):
        started = time.monotonic()
        path = urlsplit(self.path).path if not self.path.startswith("//") else "/unknown"
        rid = self.headers.get("X-Request-ID", "")
        if not re.fullmatch(r"[a-zA-Z0-9._]{1,48}", rid):
            rid = uuid.uuid4().hex
        ready = self.server.ready_file.is_file()
        if path == "/live":
            status, state = 200, "alive"
        elif path in ("/ready", "/report"):
            status = 200 if ready else 503
            state = ("ready" if path == "/ready" else "report_ok") if ready else "not_ready"
        else:
            status, state, path = 404, "not_found", "/unknown"
        body = json.dumps({"state": state, "request_id": rid}, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Request-ID", rid)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
        print(json.dumps({"ts": int(time.time()), "request_id": rid, "route": path,
                          "status": status, "ms": round((time.monotonic()-started)*1000, 3)}), flush=True)


def service(host, port, marker):
    server = ThreadingHTTPServer((host, port), Handler)
    server.ready_file = Path(marker)
    return server


if __name__ == "__main__":
    with service(os.getenv("HOST", "127.0.0.1"), int(os.getenv("PORT", "18098")),
                 os.getenv("READY_FILE", "ready.flag")) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
