#!/usr/bin/env python3
"""Reformat the BSB dataset into a compact, array-based JSON structure.

Input shape:
    { translation, books: [{ name, chapters: [{ chapter, verses: [{ verse, text }] }] }] }

Output shape:
    { translation, books: [{ name, chapters: [{ chapter, verses: [[verse, text]] }] }] }

The source file is never modified. By default the script also refuses to
overwrite an existing output file; pass --force to replace it.
"""

import argparse
import json
from pathlib import Path

DEFAULT_INPUT = Path("public/BSB.min.json")
DEFAULT_OUTPUT = Path("public/BSB.compact.json")


def as_int(value, context):
    """Convert a number or numeric string to int, with a useful error message."""
    try:
        return int(value)
    except (TypeError, ValueError) as error:
        raise ValueError(f"{context} must be an integer, got {value!r}") from error


def convert(data):
    """Return a new dict in the compact format; raise ValueError on bad input."""
    if not isinstance(data, dict):
        raise ValueError("Top-level JSON value must be an object.")

    translation = data.get("translation")
    if not isinstance(translation, str):
        raise ValueError("'translation' must be a string.")

    books = data.get("books")
    if not isinstance(books, list):
        raise ValueError("'books' must be an array.")

    converted_books = []
    counts = {"books": 0, "chapters": 0, "verses": 0}

    for book_index, book in enumerate(books):
        if not isinstance(book, dict):
            raise ValueError(f"books[{book_index}] must be an object.")
        name = book.get("name")
        if not isinstance(name, str):
            raise ValueError(f"books[{book_index}].name must be a string.")
        chapters = book.get("chapters")
        if not isinstance(chapters, list):
            raise ValueError(f"books[{book_index}].chapters must be an array.")

        converted_chapters = []
        for chapter_index, chapter in enumerate(chapters):
            context = f"books[{book_index}].chapters[{chapter_index}]"
            if not isinstance(chapter, dict):
                raise ValueError(f"{context} must be an object.")
            number = as_int(chapter.get("chapter"), f"{context}.chapter")
            verses = chapter.get("verses")
            if not isinstance(verses, list):
                raise ValueError(f"{context}.verses must be an array.")

            converted_verses = []
            for verse_index, verse in enumerate(verses):
                verse_context = f"{context}.verses[{verse_index}]"
                if not isinstance(verse, dict):
                    raise ValueError(f"{verse_context} must be an object.")
                verse_number = as_int(verse.get("verse"), f"{verse_context}.verse")
                text = verse.get("text")
                if not isinstance(text, str):
                    raise ValueError(f"{verse_context}.text must be a string.")
                converted_verses.append([verse_number, text])

            converted_chapters.append({"chapter": number, "verses": converted_verses})
            counts["chapters"] += 1
            counts["verses"] += len(converted_verses)

        converted_books.append({"name": name, "chapters": converted_chapters})
        counts["books"] += 1

    return {"translation": translation, "books": converted_books}, counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "input", nargs="?", type=Path, default=DEFAULT_INPUT, help="source JSON file"
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help=f"destination JSON file (default: {DEFAULT_OUTPUT})",
    )
    parser.add_argument(
        "--force", action="store_true", help="overwrite the output file if it exists"
    )
    args = parser.parse_args()

    if args.input.resolve() == args.output.resolve():
        parser.error("input and output must be different files")

    with args.input.open(encoding="utf-8") as source:
        data = json.load(source)

    result, counts = convert(data)
    payload = json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"

    mode = "w" if args.force else "x"
    try:
        with args.output.open(mode, encoding="utf-8") as destination:
            destination.write(payload)
    except FileExistsError:
        parser.error(f"{args.output} already exists (use --force to overwrite it)")

    print(
        f"Wrote {args.output} "
        f"({counts['books']} books, {counts['chapters']} chapters, "
        f"{counts['verses']} verses, {len(payload.encode('utf-8')):,} bytes)."
    )


if __name__ == "__main__":
    main()
