"""
Unified Textbook PDF Ingestion Pipeline (Classes 6-12)
======================================================
Automatically scans the `img/` or `data/textbooks/` directory for any PDF textbooks,
extracts text page-by-page, detects Class & Chapter metadata, and updates
`data/textbooks/master_textbook_index.json` with page-exact citations.

Run:
    python -m backend.scripts.ingest_textbook_pdfs
"""

import os
import sys
import json
import re
import logging
from pathlib import Path
import pypdf

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

OUTPUT_DIR = PROJECT_ROOT / "data" / "textbooks"
SEARCH_DIRS = [PROJECT_ROOT / "img", PROJECT_ROOT / "data" / "textbooks"]

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("pdf_indexer")

def detect_class(filename: str) -> int:
    match = re.search(r"class[-_ ]?([0-9]{1,2})", filename, re.IGNORECASE)
    if match:
        return int(match.group(1))
    return 10

def ingest_all_pdfs():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    pdf_files = []
    
    for s_dir in SEARCH_DIRS:
        if s_dir.exists():
            for f in s_dir.glob("*.pdf"):
                if f not in pdf_files:
                    pdf_files.append(f)

    if not pdf_files:
        log.warning("No PDF files found in img/ or data/textbooks/")
        return

    log.info(f"Discovered {len(pdf_files)} PDF textbook(s) to index.")
    master_records = []

    for pdf_path in pdf_files:
        student_class = detect_class(pdf_path.name)
        clean_title = pdf_path.stem.replace("_", " ").replace("-", " ")
        log.info(f"Processing: {pdf_path.name} (Class {student_class})...")

        try:
            reader = pypdf.PdfReader(str(pdf_path))
            total_pages = len(reader.pages)
            book_records = []

            for idx in range(total_pages):
                try:
                    raw_text = reader.pages[idx].extract_text() or ""
                    clean_text = " ".join(raw_text.split())
                    if len(clean_text) < 60:
                        continue

                    rec = {
                        "book": clean_title,
                        "class": student_class,
                        "page_number": idx + 1,
                        "citation": f"{clean_title}, Page {idx + 1}",
                        "text": clean_text
                    }
                    book_records.append(rec)
                    master_records.append(rec)
                except Exception as ex:
                    log.debug(f"Skipping page {idx + 1}: {ex}")

            log.info(f"Indexed {len(book_records)} pages from {pdf_path.name}")
        except Exception as e:
            log.error(f"Error reading {pdf_path.name}: {e}")

    master_file = OUTPUT_DIR / "master_textbook_index.json"
    with open(master_file, "w", encoding="utf-8") as out:
        json.dump(master_records, out, indent=2, ensure_ascii=False)

    log.info(f"COMPLETE: Indexed {len(master_records)} total pages across all textbooks into {master_file}")

if __name__ == "__main__":
    ingest_all_pdfs()
