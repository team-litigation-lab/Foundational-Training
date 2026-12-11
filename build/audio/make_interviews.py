#!/usr/bin/env python3
"""Renders the Transcription Activity's two client-to-attorney interviews (build/audio/interviews.json) to
ft/day9/audio/<id>.mp3, with Kokoro voices through build/audio/speech.py: Atty. Magdalena in the sample guide's voice
(the consultation in intake_samples.json), each client in their own.

  pip install kokoro-onnx soundfile numpy
  python3 build/audio/make_interviews.py <folder with kokoro.onnx and voices.bin>

The model and voices are Kokoro v1.0 (see speech.py). So the conversation doesn't sound read: each line is spoken
sentence by sentence with natural pauses, the attorney speaks assured and unhurried (ROLES["professional"]: softer
when she's sorry, slow on read-backs), and the pause before a line varies (shorter after a quick reply, longer before
a long answer). So it sounds like a recorded call, not a studio: the client is heard over the phone line, the attorney in
her office, a breath comes before some long answers, and a quiet room tone runs under it all (MIX). The script itself is
spoken the way people talk (interviews.json: a few fillers and restarts, every fact unchanged). Prints each recording's
length; the timings are the same every run. Needs ffmpeg."""
import json, os, random, subprocess, sys, tempfile
import numpy as np, soundfile as sf

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(R, "build/audio/interviews.json")
OUT = os.path.join(R, "ft/day9/audio")
os.environ["KOKORO_DIR"] = sys.argv[1] if len(sys.argv) > 1 else "voices"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import speech

def gap(prev, nxt, same):
    """Seconds of silence before the next line: a quick reply comes quickly, a long answer after a breath."""
    if same: return random.uniform(0.25, 0.4)
    g = random.uniform(0.35, 0.6)
    if prev.rstrip().endswith("?"): g -= 0.08
    if len(nxt.split()) > 25: g += random.uniform(0.1, 0.25)
    return max(0.2, g)

def breath(rnd, rate):
    """a soft in-breath before a long answer: shaped noise, mostly in the voice's range"""
    n = int(rnd.uniform(0.22, 0.34) * rate)
    x = np.random.default_rng(rnd.randrange(1 << 30)).standard_normal(n).astype(np.float32)
    f = np.fft.rfft(x); hz = np.fft.rfftfreq(n, 1 / rate); f[(hz < 400) | (hz > 3000)] *= 0.15; x = np.fft.irfft(f, n).astype(np.float32)
    env = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    return x / (np.abs(x).max() + 1e-9) * env * rnd.uniform(0.02, 0.03)

# how it sounds recorded: the attorney in her office (a touch of room), the client on the phone (the line's narrow band,
# a little compressed), a quiet room tone under both, the level evened out like a recorded call
MIX = ("[0]highpass=f=80,aecho=0.8:0.85:18|31:0.07|0.04[a];"
       "[1]highpass=f=320,lowpass=f=3300,acompressor=threshold=0.1:ratio=3:attack=5:release=80,volume=1.15[c];"
       "[2]lowpass=f=900[n];[a][c][n]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-18:TP=-2")

def main():
    d = json.load(open(SRC)); os.makedirs(OUT, exist_ok=True)
    for it in d["interviews"]:
        random.seed(it["id"]); rnd = random.Random(it["id"] + "/breath")
        who = {"A": d["voices"]["A"], "C": d["voices"][it["client"]]}
        speed = {"A": d["speed"]["A"], "C": d["speed"][it["client"]]}
        rate, t, placed = speech.RATE, 0.0, []
        for i, (w, text) in enumerate(it["lines"]):
            if i:
                g = gap(it["lines"][i - 1][1], text, it["lines"][i - 1][0] == w)
                t += g
            audio = speech.speak(text, who[w], speed[w], "professional" if w == "A" else None, first=(i == 0), seed=f"{it['id']}/{i}")
            if i and len(text.split()) > 20 and rnd.random() < 0.7:   # a breath in the pause before a long answer
                br = breath(rnd, rate); placed.append((w, max(0.0, t - len(br) / rate - 0.03), br))
            placed.append((w, t, audio)); t += len(audio) / rate
        n = int(t * rate) + rate
        tracks = {"A": np.zeros(n, dtype=np.float32), "C": np.zeros(n, dtype=np.float32)}
        for w, at, a in placed:
            k = int(at * rate); tracks[w][k:k + len(a)] += a
        with tempfile.TemporaryDirectory() as tmp:
            paths = []
            for w in ("A", "C"):
                pth = os.path.join(tmp, w + ".wav"); sf.write(pth, tracks[w], rate); paths.append(pth)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", paths[0], "-i", paths[1],
                            "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.003:sample_rate={rate}",
                            "-filter_complex", MIX, "-ac", "1", "-b:a", "48k", os.path.join(OUT, it["id"] + ".mp3")], check=True)
        print(f"{it['id']}: {int(t // 60)}:{int(t % 60):02d}, {len(it['lines'])} lines")

main()
