"""Serve the frontend locally with: python run.py."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def main():
    handler = partial(
        SimpleHTTPRequestHandler,
        directory=str(Path(__file__).resolve().parent),
    )
    with ThreadingHTTPServer(("127.0.0.1", 8765), handler) as server:
        print("FirstStep is running at http://127.0.0.1:8765/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
