#!/usr/bin/env python3
"""Expand the school-project search catalog to exactly 1,000 records.

The added entries are clearly marked as local demo catalog records and use
copyright-safe local SVG covers. Existing records are preserved.
"""
from __future__ import annotations

import json
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
BOOKS_PATH = ROOT / "data" / "books.json"

# Curated title/author vocabulary keeps the generated demo records readable,
# searchable and varied without copying commercial cover artwork.
LANGUAGE_CONFIG = [
    ("English", 350, ["S4", "S5", "S6", "S7", "S8"], [
        "A Guide to", "Foundations of", "Introduction to", "The Practice of", "Principles of",
        "Exploring", "Designing", "Understanding", "Stories of", "The Future of",
    ], [
        "Learning", "Business", "Data Science", "Creative Thinking", "Leadership", "Sustainability",
        "Digital Culture", "Communication", "Public Health", "Entrepreneurship", "World Literature",
        "Education", "Human Psychology", "Library Science", "Travel Writing", "Media Studies",
    ], ["Maya Thompson", "Daniel Carter", "Sofia Bennett", "Ethan Wilson", "Ava Morgan", "Noah Brooks"]),
    ("Myanmar", 120, ["S1", "S2", "S3"], [
        "A Study of", "Stories from", "An Introduction to", "The Art of", "Understanding",
        "Notes on", "A Reader in", "Paths through",
    ], [
        "Myanmar Culture", "Modern Myanmar History", "Burmese Poetry", "Community Learning", "Folk Tales",
        "Language and Society", "Education Practice", "Ethics and Everyday Life", "Traditional Arts", "Young Readers",
    ], ["Maung Htin", "Khin Myo Chit", "Ma Sandar", "Min Thu Wun", "Than Shwe", "Hlaing Win"]),
    ("Thai", 100, ["S1", "S2", "S3"], [
        "Introduction to", "The Art of", "Stories from", "A Guide to", "Learning",
        "Thai Classics:", "Exploring", "Understanding",
    ], [
        "Thai Culture", "Thai History", "Creative Writing", "Business Studies", "Digital Learning",
        "Southeast Asian Literature", "Community Health", "Thai Folklore", "Environmental Studies", "Travel in Thailand",
    ], ["Somsak Prasert", "Nok Kanjana", "Wichai Suriya", "Pimchanok Arun", "Chaiwat Boonmee"]),
    ("Vietnamese", 90, ["S9"], [
        "Nhập môn", "Khám phá", "Câu chuyện về", "Hướng dẫn", "Nghệ thuật của",
        "Tìm hiểu", "Đọc cùng", "Những bài học về",
    ], [
        "Văn hóa Việt Nam", "Lịch sử Việt Nam", "Giáo dục hiện đại", "Kinh doanh sáng tạo", "Văn học trẻ",
        "Kỹ năng sống", "Môi trường và cộng đồng", "Tâm lý học", "Công nghệ số", "Du lịch Việt Nam",
    ], ["Nguyen Minh Anh", "Tran Bao Chau", "Le Quang Huy", "Pham Thu Ha", "Vo Thanh Nam"]),
    ("Japanese", 60, ["S9"], [
        "Introduction to", "Stories of", "Exploring", "The Art of", "A Reader in",
        "Understanding", "Notes on", "Learning",
    ], [
        "Japanese Culture", "Modern Japan", "Classical Literature", "Design Thinking", "Community Life",
        "Language Learning", "Environmental Ideas", "Stories for Students", "Digital Society", "Travel Notes",
    ], ["Haruka Sato", "Kenji Mori", "Yuki Tanaka", "Aiko Nakamura", "Daichi Ito"]),
    ("Chinese", 60, ["S9"], [
        "Introduction to", "Stories from", "Exploring", "The Art of", "A Reader in",
        "Understanding", "New Ideas in", "Learning",
    ], [
        "Chinese Culture", "Modern China", "Classical Stories", "Business and Society", "Design and Creativity",
        "Language Practice", "Environmental Studies", "Student Life", "Digital Innovation", "Travel Notes",
    ], ["Li Wei", "Zhang Min", "Chen Yu", "Wang Jie", "Liu Fang"]),
    ("Korean/Malay", 25, ["S9"], [
        "Introduction to", "Stories from", "Exploring", "The Art of", "A Guide to",
    ], [
        "Korean Culture", "Malay Heritage", "Learning Together", "Asian Business", "Community Stories",
    ], ["Han Seo-jun", "Nur Aisyah", "Park Min-ji", "Ahmad Faiz"]),
]

COVER_PALETTE = {
    "English": ("#234e52", "#d8f3dc", "English Collection"),
    "Myanmar": ("#5b2c6f", "#f5d0fe", "Myanmar Collection"),
    "Thai": ("#8b3a3a", "#ffe4c4", "Thai Collection"),
    "Vietnamese": ("#155e75", "#cffafe", "Vietnamese Collection"),
    "Japanese": ("#3f3cbb", "#e0e7ff", "Japanese Collection"),
    "Chinese": ("#9a3412", "#ffedd5", "Chinese Collection"),
    "Korean/Malay": ("#166534", "#dcfce7", "Korean / Malay Collection"),
}


def slug(s: str) -> str:
    return "".join(ch.lower() if ch.isalnum() else "-" for ch in s).strip("-")[:42]


def make_cover(path: Path, title: str, author: str, language: str) -> None:
    dark, light, label = COVER_PALETTE[language]
    words = title.split()
    line1 = escape(" ".join(words[:3]))
    line2 = escape(" ".join(words[3:6])) if len(words) > 3 else ""
    author_text = escape(author)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" role="img" aria-label="{escape(title)} by {author_text}">
<rect width="600" height="900" fill="{dark}"/><rect x="28" y="28" width="544" height="844" rx="18" fill="none" stroke="{light}" stroke-width="4"/>
<circle cx="500" cy="120" r="78" fill="{light}" opacity=".18"/><path d="M0 680 Q220 580 600 700 V900 H0Z" fill="{light}" opacity=".12"/>
<text x="54" y="110" fill="{light}" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="3">PIM LIBRARY</text>
<text x="54" y="355" fill="white" font-family="Georgia,serif" font-size="48" font-weight="700">{line1}</text>
<text x="54" y="420" fill="white" font-family="Georgia,serif" font-size="48" font-weight="700">{line2}</text>
<line x1="54" y1="490" x2="220" y2="490" stroke="{light}" stroke-width="6"/>
<text x="54" y="555" fill="{light}" font-family="Arial,sans-serif" font-size="28">{author_text}</text>
<text x="54" y="810" fill="{light}" font-family="Arial,sans-serif" font-size="18" letter-spacing="2">{escape(label.upper())}</text>
<text x="54" y="842" fill="white" opacity=".75" font-family="Arial,sans-serif" font-size="15">LOCAL DEMO COVER · SEARCH COLLECTION</text>
</svg>'''
    path.write_text(svg, encoding="utf-8")


def main() -> None:
    books = json.loads(BOOKS_PATH.read_text(encoding="utf-8"))
    if len(books) >= 1000:
        print(f"catalog already contains {len(books)} books; no changes made")
        return
    existing_titles = {b["title"].casefold() for b in books}
    shelves = json.loads((ROOT / "data" / "shelves.json").read_text(encoding="utf-8"))
    shelf_by_id = {s["id"]: s for s in shelves}
    next_id = max(int(b["id"]) for b in books) + 1
    cover_paths = {}
    additions = []

    # Add a local fallback to any legacy record whose cover is absent or points
    # to a missing file. This makes the whole existing result set render a cover.
    existing_cover_files = sorted(ROOT.glob("search-cover-*.svg"))
    for i, b in enumerate(books):
        cover = ROOT / str(b.get("cover", ""))
        if not b.get("cover") or not cover.exists():
            b["cover"] = existing_cover_files[i % len(existing_cover_files)].name
            b["coverSource"] = "local demo fallback cover"
        if b.get("zone") in (9, 10) and "shelf" not in b:
            candidates = [s for s in shelves if s["zone"] == b["zone"]]
            if candidates:
                s = candidates[i % len(candidates)]
                b["shelf"] = s["id"]
                b["row"] = (i % s["rows"]) + 1
                b["column"] = (i % s["columns"]) + 1
        if "language" not in b:
            b["language"] = "English" if b.get("zone") in (4, 6) else "Thai"

    for language, quota, shelf_ids, prefixes, subjects, authors in LANGUAGE_CONFIG:
        made = 0
        n = 0
        while made < quota:
            prefix = prefixes[n % len(prefixes)]
            subject = subjects[(n // len(prefixes)) % len(subjects)]
            # The numbered series makes every generated title unique while the
            # human-readable phrase remains useful in search results.
            title = f"{prefix} {subject} {made + 1:03d}"
            author = authors[n % len(authors)]
            n += 1
            if title.casefold() in existing_titles:
                continue
            existing_titles.add(title.casefold())
            shelf_id = shelf_ids[made % len(shelf_ids)]
            shelf = shelf_by_id[shelf_id]
            book_id = next_id
            next_id += 1
            call_prefix = {"English": "E", "Myanmar": "MY", "Thai": "TH", "Vietnamese": "VI", "Japanese": "JA", "Chinese": "ZH", "Korean/Malay": "KM"}[language]
            cover_name = f"catalog-cover-{slug(language)}.svg"
            if cover_name not in cover_paths:
                cover_paths[cover_name] = (language, title, author)
            additions.append({
                "id": book_id,
                "title": title,
                "author": author,
                "callNumber": f"{call_prefix} {2000 + made // 10}.{(made % 10) + 1} PIM",
                "zone": shelf["zone"],
                "shelf": shelf_id,
                "row": (made % shelf["rows"]) + 1,
                "column": (made % shelf["columns"]) + 1,
                "available": (book_id % 7) != 0,
                "cover": cover_name,
                "coverSource": "local demo catalog cover",
                "catalogueUrl": "#",
                "bookNo": f"BK-{book_id:04d}",
                "codeNo": f"{call_prefix} {2000 + made // 10}.{(made % 10) + 1} PIM",
                "language": language,
                "format": "Printed Book",
            })
            made += 1

    books.extend(additions)
    assert len(books) == 1000, len(books)
    BOOKS_PATH.write_text(json.dumps(books, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for name, (language, title, author) in cover_paths.items():
        make_cover(ROOT / name, title, author, language)

    print(f"books={len(books)} additions={len(additions)} covers_generated={len(cover_paths)}")
    print("cover files:", ", ".join(sorted(cover_paths)))


if __name__ == "__main__":
    main()
