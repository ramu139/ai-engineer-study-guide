#!/usr/bin/env python3
"""Zero-dependency local server + secure /api/chat proxy for AI Engineer OS.

Usage:
    python start_platform.py              # serves on http://127.0.0.1:8080/platform/
    python start_platform.py --port 3000  # custom port
    python start_platform.py --no-open    # do not open browser tab

Optional .env variables (keeps keys off the browser, per Phase 6.5):
    GEMINI_API_KEY=...
    OPENAI_API_KEY=...
    AI_BASE_URL=https://api.openai.com/v1
    AI_MODEL=gemini-2.5-flash
"""

from __future__ import annotations

import argparse
import functools
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = pathlib.Path(__file__).resolve().parent


def load_dotenv(env_path: pathlib.Path) -> None:
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def call_gemini(system: str, messages: list[dict], model: str, api_key: str) -> str:
    chosen = model or os.environ.get("AI_MODEL") or "gemini-2.5-flash"
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{urllib.parse.quote(chosen)}:generateContent?key={urllib.parse.quote(api_key)}"
    )
    contents = [
        {
            "role": "model" if m.get("role") == "assistant" else "user",
            "parts": [{"text": str(m.get("content", ""))}],
        }
        for m in messages
    ]
    payload = {
        "system_instruction": {"parts": [{"text": system}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.45, "maxOutputTokens": 1200},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    return "".join(p.get("text", "") for p in parts).strip() or "Empty response."


def call_openai(system: str, messages: list[dict], model: str, api_key: str) -> str:
    base = (os.environ.get("AI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    chosen = model or os.environ.get("AI_MODEL") or "gpt-4o-mini"
    payload = {
        "model": chosen,
        "temperature": 0.45,
        "messages": [{"role": "system", "content": system}]
        + [{"role": m.get("role", "user"), "content": str(m.get("content", ""))} for m in messages],
    }
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    req = urllib.request.Request(
        f"{base}/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data.get("choices", [{}])[0].get("message", {}).get("content", "").strip() or "Empty response."


class PlatformHandler(SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def do_GET(self) -> None:
        if self.path in ("/", "/index.html"):
            self.send_response(302)
            self.send_header("Location", "/platform/")
            self.end_headers()
            return
        if self.path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "geminiConfigured": bool(os.environ.get("GEMINI_API_KEY")),
                "openaiConfigured": bool(os.environ.get("OPENAI_API_KEY")),
                "baseUrl": os.environ.get("AI_BASE_URL", ""),
            })
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path != "/api/chat":
            self._send_json(404, {"error": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except (ValueError, json.JSONDecodeError):
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        system = str(body.get("system", ""))
        messages = body.get("messages", [])
        model = str(body.get("model", "")).strip()

        gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
        openai_key = os.environ.get("OPENAI_API_KEY", "").strip()

        try:
            if gemini_key:
                reply = call_gemini(system, messages, model, gemini_key)
                self._send_json(200, {"reply": reply, "provider": "gemini"})
            elif openai_key or os.environ.get("AI_BASE_URL"):
                reply = call_openai(system, messages, model, openai_key)
                self._send_json(200, {"reply": reply, "provider": "openai"})
            else:
                self._send_json(400, {
                    "error": "No server API key found. Add GEMINI_API_KEY or OPENAI_API_KEY to .env and restart start_platform.py, or switch to Offline Coach / BYOK in Settings."
                })
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="ignore")[:240]
            self._send_json(502, {"error": f"Upstream API error ({e.code}): {detail}"})
        except Exception as e:
            self._send_json(502, {"error": f"Proxy request failed: {e}"})

    def _send_json(self, status: int, data: dict) -> None:
        raw = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


class PlatformServer(ThreadingHTTPServer):
    request_queue_size = 64
    daemon_threads = True
    allow_reuse_address = True


def main() -> None:
    parser = argparse.ArgumentParser(description="Run AI Engineer Learning Platform locally")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")

    handler = functools.partial(PlatformHandler, directory=str(ROOT))
    server = PlatformServer((args.host, args.port), handler)
    url = f"http://{args.host}:{args.port}/platform/"
    print(f"AI Engineer OS running at {url}")
    print("Press Ctrl+C to stop.")
    if not args.no_open:
        try:
            webbrowser.open(url)
        except Exception:
            pass
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    sys.exit(main())
