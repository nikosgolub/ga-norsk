#!/usr/bin/env python3
"""Word audio (WORD-AUDIO SPEC 1.12): one mp3 per word into audio/w/<hash>.mp3, voice nb-NO-PernilleNeural via edge-tts
(owner 1.12: Azure closed for good, no key needed). Resumable: existing files are skipped.
  node tools/word-list.mjs > /tmp/words.jsonl
  <venv>/bin/python tools/make-word-audio.py /tmp/words.jsonl            (venv: Tech Lead/.claude/tools/venv-tts, pip install edge-tts)
"""
import asyncio, json, os, sys, time
import edge_tts

VOICE, RATE = "nb-NO-PernilleNeural", "-5%"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio", "w")

async def one(t, path, tries=5):
    for k in range(tries):
        try:
            await edge_tts.Communicate(t, VOICE, rate=RATE).save(path + ".part")
            if os.path.getsize(path + ".part") < 1000: raise RuntimeError("too small")
            os.replace(path + ".part", path); return True
        except Exception as e:                       # throttling shows up as close code 1007 / connection errors
            await asyncio.sleep(2 * (k + 1))
    print("FAILED", t, file=sys.stderr); return False

async def main(src):
    os.makedirs(OUT, exist_ok=True)
    items = [json.loads(l) for l in open(src, encoding="utf-8") if l.strip()]
    todo = [i for i in items if not os.path.exists(os.path.join(OUT, i["h"] + ".mp3"))]
    print("%d words, %d to make" % (len(items), len(todo)), flush=True)
    sem, done, t0 = asyncio.Semaphore(3), [0], time.time()
    async def job(i):
        async with sem:
            await one(i["t"], os.path.join(OUT, i["h"] + ".mp3")); done[0] += 1
            if done[0] % 50 == 0: print("%d/%d  %ds" % (done[0], len(todo), time.time() - t0), flush=True)
            await asyncio.sleep(0.3)
    await asyncio.gather(*(job(i) for i in todo))
    print("done", flush=True)

asyncio.run(main(sys.argv[1]))
