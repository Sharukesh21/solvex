"""
migrate_chapters.py — now a no-op stub.
TN Physics content is loaded via: python -m backend.scripts.ingest_tn_physics
"""
def migrate_chapters():
    print("ℹ️  Chapter migration is handled by the TN Physics ingestion pipeline.")
    print("   Run: python -m backend.scripts.ingest_tn_physics")

if __name__ == "__main__":
    migrate_chapters()
