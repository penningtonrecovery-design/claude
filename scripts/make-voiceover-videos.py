#!/usr/bin/env python3
"""Build vertical (1080x1920) captioned videos for the "Things your dad never taught you"
voiceover series.

Reads docs/marketing/voiceover-scripts.json and the MP3s beside it, and writes
docs/marketing/videos/episode-NN-<slug>.mp4.

Captions are timed without a transcription service: we know the exact script, so each
sentence is matched to a stretch of speech between the pauses ffmpeg detects in the
audio, then split into short phrases timed by character count.

Needs: python3 with Pillow, ffmpeg built with libass, and the Inter font.
Usage:  python3 scripts/make-voiceover-videos.py [episode numbers...]
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
MARKETING = ROOT / "docs" / "marketing"
OUT = MARKETING / "videos"
PORTRAITS = ["black", "east-asian", "latino", "south-asian", "white"]
W, H = 1080, 1920
FONT_DIR = Path("/usr/share/fonts/opentype/inter")
CAPTION_TOP = 1300  # captions sit below the portrait

# ---------------------------------------------------------------- audio timing


def duration(mp3):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
        capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def silences(mp3, min_len=0.3):
    err = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(mp3), "-af",
         f"silencedetect=noise=-35dB:d={min_len}", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    return list(zip(starts, ends))


def speech_regions(mp3):
    total = duration(mp3)
    regions, t = [], 0.0
    for s, e in silences(mp3):
        if s > t + 0.05:
            regions.append((t, s))
        t = e
    if total > t + 0.05:
        regions.append((t, total))
    return regions


def sentences(script):
    text = re.sub(r"<#[0-9.]+#>", " ", script)
    text = re.sub(r"\s+", " ", text).strip()
    # a sentence ends at . ? or ! (plus any closing quote) followed by a space or the end
    return [m.group(0).strip() for m in re.finditer(r'.+?[.?!]"?(?=\s|$)', text)]


def align(sents, regions):
    """Assign consecutive speech regions to each sentence (dynamic programming).

    Each sentence takes one or more whole regions; cost is the squared difference
    between its speaking time and the time its length predicts."""
    n, m = len(sents), len(regions)
    if m < n:  # fewer pauses than sentences: merge sentences proportionally later
        return None
    chars = [max(len(s), 1) for s in sents]
    speak = [e - s for s, e in regions]
    rate = sum(speak) / sum(chars)
    INF = float("inf")
    cost = [[INF] * (m + 1) for _ in range(n + 1)]
    back = [[0] * (m + 1) for _ in range(n + 1)]
    cost[0][0] = 0.0
    prefix = [0.0]
    for x in speak:
        prefix.append(prefix[-1] + x)
    for i in range(1, n + 1):
        for j in range(i, m - (n - i) + 1):
            want = chars[i - 1] * rate
            for k in range(i - 1, j):
                if cost[i - 1][k] == INF:
                    continue
                got = prefix[j] - prefix[k]
                c = cost[i - 1][k] + (got - want) ** 2
                if c < cost[i][j]:
                    cost[i][j], back[i][j] = c, k
    spans, j = [], m
    for i in range(n, 0, -1):
        k = back[i][j]
        spans.append(regions[k:j])
        j = k
    return list(reversed(spans))


def phrases(sentence, max_chars=30):
    """Split a sentence into caption phrases, preferring breaks after punctuation."""
    words = sentence.split()
    out, cur = [], []
    for w in words:
        trial = " ".join(cur + [w])
        if cur and len(trial) > max_chars:
            out.append(" ".join(cur))
            cur = [w]
        else:
            cur.append(w)
            if re.search(r"[,:;]$", w) and len(" ".join(cur)) >= 12:
                out.append(" ".join(cur))
                cur = []
    if cur:
        # avoid a lonely last word
        if out and len(cur) == 1 and len(out[-1]) + len(cur[0]) < max_chars + 8:
            out[-1] += " " + cur[0]
        else:
            out.append(" ".join(cur))
    return out


def timed_captions(script, mp3):
    sents = sentences(script)
    regions = speech_regions(mp3)
    spans = align(sents, regions)
    if spans is None:  # fallback: spread over the whole file by length
        total = duration(mp3)
        spans = [[(0, total)]] * len(sents)
    caps = []
    for sent, span in zip(sents, spans):
        # map character positions onto speaking time inside this sentence's regions
        speak_total = sum(e - s for s, e in span)
        ph = phrases(sent)
        total_chars = sum(len(p) for p in ph)

        def at(frac):
            t_left = frac * speak_total
            for s, e in span:
                if t_left <= (e - s) + 1e-9:
                    return s + t_left
                t_left -= e - s
            return span[-1][1]

        done = 0
        for p in ph:
            start = at(done / total_chars)
            done += len(p)
            end = at(done / total_chars)
            caps.append([start, end, p])
    # hold each caption until the next begins (no blank flicker in short gaps)
    for a, b in zip(caps, caps[1:]):
        if b[0] - a[1] < 1.2:
            a[1] = b[0]
    return caps


# ---------------------------------------------------------------- visuals


def font(name, size):
    return ImageFont.truetype(str(FONT_DIR / name), size)


def wrap(draw, text, fnt, width):
    lines, cur = [], ""
    for w in text.split():
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=fnt) <= width:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def background(ep, portrait):
    img = Image.new("RGB", (W, H))
    top, bottom = (46, 34, 27), (18, 14, 12)
    px = img.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(top[i] * (1 - t) + bottom[i] * t) for i in range(3))
        for x in range(W):
            px[x, y] = c
    draw = ImageDraw.Draw(img)

    # series label + episode title
    label = "THINGS YOUR DAD NEVER TAUGHT YOU"
    f_label = font("Inter-SemiBold.otf", 34)
    spaced = " ".join(label)  # letter-spacing
    f_label_w = draw.textlength(spaced, font=f_label)
    draw.text(((W - f_label_w) / 2, 170), spaced, font=f_label, fill=(224, 170, 102))
    f_num = font("Inter-Medium.otf", 36)
    num = f"No. {ep['number']}"
    draw.text(((W - draw.textlength(num, font=f_num)) / 2, 228), num, font=f_num, fill=(200, 185, 170))
    f_title = font("InterDisplay-Bold.otf", 76)
    y = 300
    for line in wrap(draw, ep["title"], f_title, W - 160):
        draw.text(((W - draw.textlength(line, font=f_title)) / 2, y), line, font=f_title,
                  fill=(250, 244, 236))
        y += 92

    # portrait: circle with a warm glow
    size = 600
    cx, cy = W // 2, 470 + size // 2 + 60
    glow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(glow).ellipse((cx - size // 2 - 30, cy - size // 2 - 30,
                                  cx + size // 2 + 30, cy + size // 2 + 30), fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(45))
    img.paste(Image.new("RGB", (W, H), (224, 150, 80)), (0, 0), glow)
    face = Image.open(ROOT / "public" / "companions" / f"{portrait}.webp").convert("RGB")
    face = face.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    img.paste(face, (cx - size // 2, cy - size // 2), mask)
    ImageDraw.Draw(img).ellipse((cx - size // 2, cy - size // 2, cx + size // 2, cy + size // 2),
                                outline=(224, 170, 102), width=5)

    # footer
    f_foot = font("Inter-Medium.otf", 34)
    foot = "Fatherly Friend  ·  an AI, not a therapist"
    draw = ImageDraw.Draw(img)
    draw.text(((W - draw.textlength(foot, font=f_foot)) / 2, 1185), foot, font=f_foot,
              fill=(190, 175, 160))
    return img


def ass_time(t):
    t = max(t, 0)
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def ass_file(caps, path):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter,72,&H00FFFFFF,&H00FFFFFF,&H00100C0A,&H80000000,-1,0,0,0,100,100,0,0,1,4,0,8,150,150,{CAPTION_TOP},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [f"Dialogue: 0,{ass_time(s)},{ass_time(e)},Cap,,0,0,0,,{{\\fad(80,80)}}{t}"
             for s, e, t in caps]
    path.write_text(head + "\n".join(lines) + "\n", encoding="utf-8")


def slug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def build(ep, work):
    mp3 = MARKETING / ep["audio"]
    portrait = PORTRAITS[(ep["number"] - 1) % len(PORTRAITS)]
    bg = work / f"bg{ep['number']:02d}.png"
    background(ep, portrait).save(bg)
    caps = timed_captions(ep["script"], mp3)
    ass = work / f"cap{ep['number']:02d}.ass"
    ass_file(caps, ass)
    out = OUT / f"episode-{ep['number']:02d}-{slug(ep['title'])}.mp4"
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-loop", "1", "-framerate", "30", "-i", str(bg), "-i", str(mp3),
        "-vf", f"ass={ass}:fontsdir={FONT_DIR}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-tune", "stillimage",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
        "-shortest", "-movflags", "+faststart", str(out)], check=True)
    return out, portrait, caps


def main():
    data = json.loads((MARKETING / "voiceover-scripts.json").read_text())
    wanted = {int(a) for a in sys.argv[1:]}
    OUT.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix="voiceover-video-"))
    for ep in data["episodes"]:
        if wanted and ep["number"] not in wanted:
            continue
        out, portrait, caps = build(ep, work)
        print(f"{out.relative_to(ROOT)}  ({portrait}, {len(caps)} captions)")


if __name__ == "__main__":
    main()
