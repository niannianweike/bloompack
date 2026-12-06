#!/usr/bin/env python3
"""Batch-synthesize & compress offline English word MP3s for PEP + Join In wordbooks.

Reads words from data/words_pep.js & data/words_joinin.js via Node ESM,
synthesizes missing MP3s with edge-tts (en-US-JennyNeural, rate=-8%),
transcodes all MP3s via ffmpeg to mono 22050Hz 24kbps (small offline footprint),
and writes data/word_audio_map.js.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import edge_tts

ROOT = Path(r"D:\aijiaoyu\xiaoyu-word-splash")
OUT_DIR = ROOT / "assets" / "audio" / "words"
MAP_OUT = ROOT / "data" / "word_audio_map.js"
VOICE = "en-US-JennyNeural"
RATE = "-8%"
TTS_CONCURRENCY = 8
COMPRESS_WORKERS = 6


def slugify_word(word: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", word.strip().lower()).strip("_")
    return s or "word"


def tts_speak_text(word: str) -> str:
    # 将 "have ... class" / "not ... at all" 转为自然连读文本
    t = re.sub(r"\.{2,}", " ", word.strip())
    t = re.sub(r"\s+", " ", t).strip()
    # 缩写字母词加空格避免读偏
    if t.lower() == "pe class":
        return "P. E. class"
    if t.lower() == "cd-rom":
        return "C D ROM"
    if t.lower() == "dvd":
        return "D V D"
    if t.lower() == "rsvp":
        return "R S V P"
    return t


def load_all_unique_words() -> list[str]:
    pep_url = (ROOT / "data" / "words_pep.js").as_uri()
    ji_url = (ROOT / "data" / "words_joinin.js").as_uri()
    script = (
        f"Promise.all([import('{pep_url}'), import('{ji_url}')]).then(([a, b]) => {{"
        "const set = new Set();"
        "for (const u of [...a.PEP_UNITS, ...b.JOININ_UNITS]) {"
        "  for (const w of u.words) {"
        "    const k = String(w.en || '').trim().toLowerCase();"
        "    if (k) set.add(k);"
        "  }"
        "}"
        "console.log(JSON.stringify(Array.from(set).sort()));"
        "});"
    )
    res = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(res.stdout)


def assign_filenames(words: list[str]) -> dict[str, str]:
    used_fnames: dict[str, str] = {}
    word_to_fname: dict[str, str] = {}
    for w in words:
        base = f"w_{slugify_word(w)}.mp3"
        if base in used_fnames and used_fnames[base] != w:
            h = hashlib.md5(w.encode("utf-8")).hexdigest()[:4]
            fname = f"w_{slugify_word(w)}_{h}.mp3"
        else:
            fname = base
        used_fnames[fname] = w
        word_to_fname[w] = fname
    return word_to_fname


async def synth_missing(word_to_fname: dict[str, str]) -> tuple[int, list[str]]:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(TTS_CONCURRENCY)
    synthesized = 0
    failed: list[str] = []

    async def synth_one(word: str, fname: str) -> None:
        nonlocal synthesized
        dest = OUT_DIR / fname
        if dest.exists() and dest.stat().st_size >= 600:
            return
        speak_txt = tts_speak_text(word)
        async with sem:
            last_err: Exception | None = None
            for attempt in range(4):
                try:
                    comm = edge_tts.Communicate(text=speak_txt, voice=VOICE, rate=RATE)
                    await comm.save(str(dest))
                    if dest.exists() and dest.stat().st_size >= 500:
                        synthesized += 1
                        return
                except Exception as exc:
                    last_err = exc
                    await asyncio.sleep(0.6 * (attempt + 1))
            failed.append(f"{word}: {last_err}")

    await asyncio.gather(*(synth_one(w, f) for w, f in word_to_fname.items()))
    return synthesized, failed


def compress_one(fname: str) -> tuple[bool, str]:
    src = OUT_DIR / fname
    if not src.exists():
        return False, f"missing {fname}"
    # Use a marker or check bitrate via size; re-encode only if > 6500B or unoptimized
    # Actually re-encode if size > 6000 or not 22050Hz mono 24k: simple fast heuristic,
    # to be 100% consistent and idempotent, keep a .compressed.ok manifest or check bitrate?
    # Better: check with ffprobe/size or just track in a tiny cache file in OUT_DIR? No cache file in repo!
    # We can check MP3 frame header or only compress files > 5500B or run ffmpeg when bitrate > 32kbps.
    # Let's check quickly with python: MPEG2 L3 22050Hz 24kbps has header bytes; easiest & fastest:
    # If file size > 5500 bytes, compress it. Wait: a 1.5s word at 24kbps = 24000/8 * 1.5 = 4500 bytes!
    # At 48kbps (edge-tts default) a 1.5s word is ~9000 bytes!
    # Let's check actual MPEG frame header in bytes!
    data = src.read_bytes()
    # Skip ID3v2 tag if present
    idx = 0
    if data[:3] == b"ID3" and len(data) >= 10:
        tag_size = (
            ((data[6] & 0x7F) << 21)
            | ((data[7] & 0x7F) << 14)
            | ((data[8] & 0x7F) << 7)
            | (data[9] & 0x7F)
        )
        idx = 10 + tag_size
    # Find frame sync 0xFF 0xE0
    already_24k = False
    for p in range(idx, min(len(data) - 4, idx + 512)):
        if data[p] == 0xFF and (data[p + 1] & 0xE0) == 0xE0:
            ver = (data[p + 1] >> 3) & 0x03  # 2 = MPEG2 (22050Hz)
            br_idx = (data[p + 2] >> 4) & 0x0F
            sr_idx = (data[p + 2] >> 2) & 0x03
            ch_mode = (data[p + 3] >> 6) & 0x03  # 3 = mono
            # For MPEG2 (ver==2) Layer3: br_idx 3 == 24kbps, sr_idx 0 == 22050Hz
            if ver == 2 and br_idx == 3 and sr_idx == 0 and ch_mode == 3:
                already_24k = True
            break
    if already_24k:
        return True, "skip"

    tmp = OUT_DIR / f".tmp_{fname}"
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(src),
        "-ac",
        "1",
        "-ar",
        "22050",
        "-b:a",
        "24k",
        str(tmp),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not tmp.exists() or tmp.stat().st_size < 400:
        if tmp.exists():
            tmp.unlink()
        return False, f"ffmpeg err {fname}: {res.stderr[:120]}"
    os.replace(tmp, src)
    return True, "compressed"


def main() -> None:
    words = load_all_unique_words()
    print(f"Loaded {len(words)} unique words from PEP + Join In.")
    word_to_fname = assign_filenames(words)

    synth_count, failed = asyncio.run(synth_missing(word_to_fname))
    print(f"TTS synthesized={synth_count}, failed={len(failed)}")
    if failed:
        for f in failed[:20]:
            print("  FAIL:", f)
        raise SystemExit(1)

    with ThreadPoolExecutor(max_workers=COMPRESS_WORKERS) as ex:
        results = list(ex.map(compress_one, word_to_fname.values()))
    comp_cnt = sum(1 for ok, st in results if ok and st == "compressed")
    errs = [st for ok, st in results if not ok]
    if errs:
        print("Compress errors:", errs[:10])
        raise SystemExit(1)

    mapping = {w: f"words/{fname}" for w, fname in sorted(word_to_fname.items())}
    js_content = (
        "// 自动生成的全词库离线单词发音映射表（路径相对于 assets/audio/）\n"
        f"export const WORD_AUDIO_MAP = {json.dumps(mapping, ensure_ascii=False, indent=2)};\n"
    )
    MAP_OUT.write_text(js_content, encoding="utf-8")

    total_bytes = sum((OUT_DIR / Path(v).name).stat().st_size for v in mapping.values())
    print(
        f"WORD_AUDIO_OK count={len(mapping)} compressed={comp_cnt} "
        f"total_bytes={total_bytes} ({total_bytes / 1024 / 1024:.2f} MB) map={MAP_OUT}"
    )


if __name__ == "__main__":
    main()
