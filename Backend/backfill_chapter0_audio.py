"""
Backfill missing chapter_0 audio for existing stories in Backend/storage.

Usage:
  cd Backend
  python backfill_chapter0_audio.py

Optional:
  python backfill_chapter0_audio.py --story the_silent_symphony
  python backfill_chapter0_audio.py --force
"""

import argparse
import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from services.audio_service import generate_audio


def parse_args():
    parser = argparse.ArgumentParser(description="Backfill chapter_0 audio for existing stories")
    parser.add_argument("--story", type=str, default=None, help="Only process a specific story folder name")
    parser.add_argument("--force", action="store_true", help="Regenerate chapter_0 even if it already exists")
    return parser.parse_args()


def get_story_folders(storage_dir: Path, story_filter: str | None):
    if story_filter:
        folder = storage_dir / story_filter
        return [folder] if folder.exists() and folder.is_dir() else []
    return [p for p in storage_dir.iterdir() if p.is_dir()]


def chapter_zero_audio_exists(story_folder: Path) -> bool:
    audio_dir = story_folder / "audio"
    return (audio_dir / "chapter_0.mp3").exists() or (audio_dir / "chapter_0.wav").exists()


def read_chapter_zero_text(story_folder: Path) -> str | None:
    story_file = story_folder / "story.txt"
    if not story_file.exists():
        return None

    try:
        with open(story_file, "r", encoding="utf-8") as file:
            story_data = json.load(file)
    except Exception:
        return None

    chapters = story_data.get("chapters", [])
    if not chapters:
        return None

    chapter_zero = chapters[0] if isinstance(chapters[0], dict) else None
    if not chapter_zero:
        return None

    content = chapter_zero.get("content")
    if not isinstance(content, str):
        return None

    text = content.strip()
    return text if text else None


async def backfill_chapter_zero_audio(story_folder: Path, force: bool):
    story_name = story_folder.name

    if chapter_zero_audio_exists(story_folder) and not force:
        print(f"[SKIP] {story_name}: chapter_0 audio already exists")
        return "skipped"

    chapter_zero_text = read_chapter_zero_text(story_folder)
    if not chapter_zero_text:
        print(f"[SKIP] {story_name}: no chapter_0 content found in story.txt")
        return "skipped"

    try:
        filename = await generate_audio(
            text=chapter_zero_text,
            chapter_index=0,
            story_folder=str(story_folder),
            speaker="Uncle_Fu",
            instruct="Speak in a clear, engaging storytelling voice.",
        )

        if not filename:
            print(f"[FAIL] {story_name}: generate_audio returned no filename")
            return "failed"

        output_path = story_folder / "audio" / filename
        if not output_path.exists():
            print(f"[FAIL] {story_name}: reported file missing at {output_path}")
            return "failed"

        print(f"[OK]   {story_name}: created {filename}")
        return "created"
    except Exception as error:
        print(f"[FAIL] {story_name}: {error}")
        return "failed"


async def main():
    args = parse_args()
    backend_dir = Path(__file__).parent
    storage_dir = backend_dir / "storage"

    if not storage_dir.exists():
        print(f"Storage directory not found: {storage_dir}")
        return

    story_folders = get_story_folders(storage_dir, args.story)
    if not story_folders:
        if args.story:
            print(f"Story folder not found: {args.story}")
        else:
            print("No story folders found in storage")
        return

    print("=" * 60)
    print("Backfilling chapter_0 audio")
    print("=" * 60)
    print(f"Stories to check: {len(story_folders)}")
    print(f"Force mode: {'ON' if args.force else 'OFF'}")
    print()

    created = 0
    skipped = 0
    failed = 0

    for story_folder in story_folders:
        status = await backfill_chapter_zero_audio(story_folder, args.force)
        if status == "created":
            created += 1
        elif status == "skipped":
            skipped += 1
        else:
            failed += 1

    print()
    print("=" * 60)
    print("Backfill complete")
    print("=" * 60)
    print(f"Created: {created}")
    print(f"Skipped: {skipped}")
    print(f"Failed:  {failed}")


if __name__ == "__main__":
    asyncio.run(main())
