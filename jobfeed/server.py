"""HTTP API for searching the job feed."""

import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from jobfeed.feed import load, search


DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "jobs.json"


def create_server(host="127.0.0.1", port=8000, jobs=None):
    """Create an API server; callers own its startup and shutdown."""
    if jobs is None:
        jobs = load(DATA_PATH)

    class JobHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            request = urlsplit(self.path)
            if request.path == "/":
                self.send_response(302)
                self.send_header("Location", "/jobs")
                self.end_headers()
                return
            if request.path != "/jobs":
                self.send_error(404, "Not found")
                return

            params = parse_qs(request.query)
            results = search(
                jobs,
                city=params.get("city", [None])[0],
                role_contains=params.get("q", [None])[0],
            )
            body = json.dumps(results).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    return ThreadingHTTPServer((host, port), JobHandler)


def main():
    parser = argparse.ArgumentParser(description="Run the job feed HTTP API.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    server = create_server(args.host, args.port)
    print(f"Serving job feed at http://{args.host}:{args.port}/jobs")
    try:
        server.serve_forever()
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
