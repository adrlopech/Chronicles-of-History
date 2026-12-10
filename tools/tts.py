"""Generate the narration with an ElevenLabs voice. ONE take only.

Usage:
  python3 tools/tts.py script.txt out.mp3 --voice VOICE_ID          # prints the credit cost and stops
  python3 tools/tts.py script.txt out.mp3 --voice VOICE_ID --yes    # actually spends the credits

Key: read from the ELEVEN_API_KEY env var or a local `.env` file (ELEVEN_API_KEY=...).
`.env` is in .gitignore. Never commit the key.
Voice: pass your ElevenLabs voice ID with --voice (or set ELEVEN_VOICE_ID).

Rules:
- One take per generation. Never loop takes.
- Say the credit cost before generating (eleven_v3 costs about 1 credit per character).
- mp3_44100_128 (192 kbps needs a higher paid tier).
"""
import os, sys, json, urllib.request

args = [a for a in sys.argv[1:] if not a.startswith("--")]
if len(args) < 2: sys.exit(__doc__)
script, out = args[0], args[1]
# Chronicles V2: the project's .env (next to tools/) is read whatever the working folder; ELEVENLABS_* names work too.
ENV = {}
_env = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
for _p in (_env, ".env"):
    if os.path.exists(_p):
        for line in open(_p, encoding="utf-8"):
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1); ENV.setdefault(k.strip(), v.strip().strip('"').strip("'"))
_get = lambda *names: next((os.environ.get(n) or ENV.get(n) for n in names if os.environ.get(n) or ENV.get(n)), None)
voice = sys.argv[sys.argv.index("--voice") + 1] if "--voice" in sys.argv else _get("ELEVEN_VOICE_ID", "ELEVENLABS_VOICE_ID")
if not voice: sys.exit("pass --voice VOICE_ID or set ELEVENLABS_VOICE_ID in .env")

key = _get("ELEVEN_API_KEY", "ELEVENLABS_API_KEY")
text = open(script, encoding="utf-8").read().strip()
print(f"{len(text)} characters  ->  about {len(text)} credits (eleven_v3), 1 take")
if "--yes" not in sys.argv: sys.exit("Not generated. Re-run with --yes once the cost is approved.")
if not key: sys.exit("Set ELEVENLABS_API_KEY in .env.")

body = {
    "text": text,
    "model_id": "eleven_v3",  # v3 reads the [audio tags] in the script
    "voice_settings": {"stability": 0.35, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True, "speed": 1.05},
}
req = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
    data=json.dumps(body).encode(), method="POST",
    headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
)
with urllib.request.urlopen(req, timeout=300) as r, open(out, "wb") as f:
    f.write(r.read())
print("wrote", out)
