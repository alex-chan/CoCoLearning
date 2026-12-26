#!/usr/bin/env python3
"""
Generate warm, expressive, single-breath American English Neural TTS audio
using Microsoft's flagship expressive voice: en-US-AvaMultilingualNeural.
All files are trimmed of leading/trailing silence with ffmpeg for crisp playback.
100% pure-static ready for Cloudflare Pages!
"""

import asyncio
import concurrent.futures
import json
import re
import shutil
import subprocess
from pathlib import Path
import edge_tts

VOICE = "en-US-AnaNeural"
RATE = "+0%"
PITCH = "+2Hz"

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "audio" / "en"
MANIFEST_JS = ROOT / "tts-manifest.js"

PHRASES = [
    # ---- Numbers 0-20 & Tens (for tap-to-count & word chips) ----
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
    "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "one hundred",

    # ---- Vocabulary Chips ----
    "How many?", "How much is it?", "What time is it?", "What comes next?",
    "plus", "minus", "equals", "greater than", "less than", "equal to",
    "more", "count", "add", "take away", "above", "below", "left", "right",
    "o'clock", "clock", "make ten", "ten frame", "tens", "ones",
    "sort", "pattern", "yuan", "coin", "buy", "level", "math", "English",
    "start", "champion", "bigger", "smaller",
    "circle", "square", "triangle", "rectangle", "parallelogram", "star", "heart",
    "cube", "cuboid", "cylinder", "sphere",
    "red", "blue", "yellow", "green", "purple", "orange",
    "fruits", "animals", "vehicles", "teddy bear", "ice cream", "balloon",
    "Sort and count!", "Put them together!", "Great job!", "Awesome! You are a math star!",

    # ---- Warm, Expressive Full-Sentence Prompts (Zero Robotic Stitching!) ----
    "Welcome to CoCo's Math and English Island! Tap a bright level to start your adventure!",

    # Counting full sentences
    "How many apples do you see? Tap each one to count with me!",
    "How many stars do you see? Tap each one to count with me!",
    "How many ducks do you see? Tap each one to count with me!",
    "How many cupcakes do you see? Tap each one to count with me!",
    "How many butterflies do you see? Tap each one to count with me!",
    "How many rockets do you see? Tap each one to count with me!",
    "How many strawberries do you see? Tap each one to count with me!",
    "How many balloons do you see? Tap each one to count with me!",

    # Positions full sentences
    "Look at the yellow box in the middle! Tap the friend above it!",
    "Look at the yellow box in the middle! Tap the friend below it!",
    "Look at the yellow box in the middle! Tap the friend to the left of it!",
    "Look at the yellow box in the middle! Tap the friend to the right of it!",

    # Addition & Subtraction full sentences
    "Let's add them together! How many do we have in all?",
    "Let's take some away! How many are left?",
    "Try making ten first! You can solve this addition!",
    "Look at the ten frame! Let's solve this subtraction together!",
    "Put the two groups together and count them all!",
    "Watch them fly away! How many are left now?",

    # 3D Shapes full sentences
    "Can you find the cube? It looks like a little dice!",
    "Can you find the cuboid? It looks like a gift box!",
    "Can you find the cylinder? It looks like a cup!",
    "Can you find the sphere? It looks like a bouncy ball!",
    "Yes! That is a cube! You found it!",
    "Yes! That is a cuboid! You found it!",
    "Yes! That is a cylinder! You found it!",
    "Yes! That is a sphere! You found it!",

    # 2D Shapes full sentences
    "Can you find the circle?",
    "Can you find the square?",
    "Can you find the triangle?",
    "Can you find the rectangle?",
    "Can you find the parallelogram?",
    "Can you find the star?",
    "Yes! That is a circle! Awesome!",
    "Yes! That is a square! Awesome!",
    "Yes! That is a triangle! Awesome!",
    "Yes! That is a rectangle! Awesome!",
    "Yes! That is a parallelogram! Awesome!",
    "Yes! That is a star! Awesome!",

    # Compare Seesaw full sentences
    "Look at the seesaw! Which number is bigger?",
    "Yes! Greater than! The big mouth eats the bigger number!",
    "Yes! Less than! You got it right!",
    "Yes! They are equal! The seesaw is balanced!",
    "Look at the heavier side of the seesaw and try again!",

    # Clocks (All 12 hours, single-breath!)
    "Look at the clock! What time is it?",
    "Look at the short red hand and try again!",
    "Yes! It is one o'clock!",
    "Yes! It is two o'clock!",
    "Yes! It is three o'clock!",
    "Yes! It is four o'clock!",
    "Yes! It is five o'clock!",
    "Yes! It is six o'clock!",
    "Yes! It is seven o'clock!",
    "Yes! It is eight o'clock!",
    "Yes! It is nine o'clock!",
    "Yes! It is ten o'clock!",
    "Yes! It is eleven o'clock!",
    "Yes! It is twelve o'clock!",

    # Sorting full sentences
    "Let's sort and count! How many fruits do you see?",
    "Let's sort and count! How many animals do you see?",
    "Let's sort and count! How many vehicles do you see?",
    "Tap each one to mark it, then count again!",

    # Tens & Ones full sentences
    "Count the ten bundles and the single sticks! What number do they make?",
    "Awesome! You know your tens and ones!",
    "Look closely at the bundles of ten and try again!",

    # RMB Money & Shop full sentences
    "Let's count the bills and coins! How much money is in the wallet?",
    "Welcome to CoCo's mini shop! How much do these two items cost together?",
    "Add the prices together and give it another try!",
    "You are a super little shopkeeper!",

    # Patterns full sentences
    "Look closely at the pattern! What comes next?",
    "Awesome! You cracked the pattern!",
    "Read the pattern from the beginning and try again!",

    # Warm Varied Praises, Encouragements & Level Complete
    "Woohoo! You got it right! Great job!",
    "Yay! That is super smart! Keep going!",
    "Fantastic! You are a real math star!",
    "Bravo! You did an amazing job!",
    "Nice try, buddy! Let's give it one more try!",
    "Almost there! Take a deep breath and try again!",
    "Hooray! Level complete! I am so proud of you!",
    "Amazing! You unlocked a shiny new sticker!",

    # ---- New Mechanics (Number Bonds, Chain Math, Half-Past, Change, Composite Shapes, Stories) ----
    "Let's split the number! Which number completes the number bond?",
    "Awesome! You completed the number bond!",
    "Let's solve this step by step from left to right!",
    "Look at the clock! The long blue hand points to six, that means half past!",
    "Yes! Half past! You are great at telling time!",
    "You are the cashier! How much change should we give back?",
    "Awesome cashier! You gave the exact right change!",
    "Look closely at this fun picture! How many shapes can you find?",
    "Great eyes! You counted every single shape!",
    "Let's read this little math story together! What is the answer?",
    "Wonderful! You solved the math story!",

    # ---- PEP Textbook Alignment (Ordinal, Front/Behind, Hundred Chart, Yuan/Jiao, Parentheses) ----
    "Look at the cute line of animals! Count from the left and find the right one!",
    "Look at the animal train! Tap the friend standing in front!",
    "Look at the animal train! Tap the friend standing behind!",
    "Look at the hundred chart! Up is minus ten, down is plus ten. Which number is missing?",
    "Awesome! You are a hundred chart master!",
    "Remember, one yuan equals ten jiao! Can you convert this money?",
    "Great job! You know yuan and jiao!",
    "Look at the parentheses! Always calculate inside the parentheses first!",
    "Super smart! You solved the parentheses problem!",
    "in front of", "behind", "first", "second", "third", "parentheses", "jiao",

    # ---- Active English Practice Modes (Listen & Match, Spelling, Pure English Challenge) ----
    "Listen carefully! Tap the card that matches the English word!",
    "Let's spell this English word! Tap the letters in the right order!",
    "Super spelling! You spelled the word right!",
    "English challenge! Listen and choose the right answer!",
    "Tap the speaker to hear the word again!",
    "Awesome English! You are getting so good!",
    "Tap each speaker to listen! Which English pronunciation matches the picture?",
    "Listen to me, then say the English word out loud!",
    "Your pronunciation sounds awesome!",
    "Tap a speaker to hear it!"
]


def slugify(text: str) -> str:
    s = text.lower().strip().replace("'", "")
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")


async def synth_one(sem: asyncio.Semaphore, text: str, path: Path):
    if path.exists() and path.stat().st_size > 1000:
        return
    for attempt in range(4):
        try:
            async with sem:
                comm = edge_tts.Communicate(text, voice=VOICE, rate=RATE, pitch=PITCH)
                await comm.save(str(path))
            return
        except Exception:
            if attempt == 3:
                raise
            await asyncio.sleep(0.8 * (attempt + 1))


def trim_silence(p: Path):
    tmp = p.with_suffix(".trim.mp3")
    af = (
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-40dB:start_silence=0.02,"
        "areverse,"
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-40dB:start_silence=0.04,"
        "areverse"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(p), "-af", af, "-b:a", "48k", str(tmp)],
        check=True
    )
    if tmp.exists() and tmp.stat().st_size > 400:
        tmp.replace(p)
    else:
        tmp.unlink(missing_ok=True)


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(4)
    manifest = {}
    tasks = []
    paths = []

    for phrase in PHRASES:
        norm = re.sub(r"\s+", " ", phrase.lower().strip())
        plain = re.sub(r"[?!.,]", "", norm).strip()
        slug = slugify(phrase)
        rel = f"audio/en/{slug}.mp3"
        out_path = OUT_DIR / f"{slug}.mp3"
        manifest[norm] = rel
        if plain:
            manifest[plain] = rel
        paths.append(out_path)
        tasks.append(synth_one(sem, phrase, out_path))

    await asyncio.gather(*tasks)

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        list(ex.map(trim_silence, paths))

    js_content = (
        f"// Auto-generated by scripts/generate_tts.py ({VOICE})\n"
        f"window.COCO_TTS_MANIFEST = {json.dumps(manifest, ensure_ascii=False, indent=2)};\n"
    )
    MANIFEST_JS.write_text(js_content, encoding="utf-8")
    print(f"Generated & trimmed {len(PHRASES)} expressive {VOICE} MP3 files in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
