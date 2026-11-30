import io
import json
import wave
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, HTTPServer

from piper import PiperVoice

MODELS = {"en": "en_US-lessac-medium", "hi": "hi_IN-priyamvada-medium"}


@lru_cache(maxsize=2)
def voice(language):
    return PiperVoice.load(MODELS[language] + ".onnx")


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/speak":
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                return self.send_error(413)
            request = json.loads(self.rfile.read(size))
            language, text = request["language"], request["text"]
            if language not in MODELS or not isinstance(text, str) or not 0 < len(text.strip()) <= 700:
                return self.send_error(400)
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        audio = io.BytesIO()
        with wave.open(audio, "wb") as wav:
            voice(language).synthesize_wav(text, wav)
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(audio.tell()))
        self.end_headers()
        self.wfile.write(audio.getvalue())


HTTPServer(("0.0.0.0", 8081), Handler).serve_forever()
