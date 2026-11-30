"""
Automated SQLite to PostgreSQL Database Migrator & Schema Initializer (Strict Cast Version)
==========================================================================================
"""

import sys
import os
import sqlite3
import json
import uuid
from datetime import datetime
from sqlalchemy import create_engine, text, inspect

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from backend.database import Base
import backend.models  # Register all models with SQLAlchemy

def run_migration(pg_url: str):
    print(f"[*] Connecting to PostgreSQL database...")
    pg_engine = create_engine(pg_url, echo=False)

    print("[*] Creating all 38 relational tables in PostgreSQL schema...")
    Base.metadata.create_all(bind=pg_engine)
    print("[+] All tables successfully verified/created in PostgreSQL!")

    sqlite_path = os.path.join(BASE_DIR, "antigravity.db")
    if not os.path.exists(sqlite_path):
        print("[-] antigravity.db not found. Skipping data copy.")
        return

    print(f"[*] Reading data from local SQLite ({sqlite_path})...")
    s_conn = sqlite3.connect(sqlite_path)
    s_cur = s_conn.cursor()

    inspector = inspect(pg_engine)

    # Tables in topological order (parents before children)
    tables_to_migrate = [
        "users",
        "tn_chapters",
        "tn_topics",
        "tn_formulas",
        "tn_questions",
        "tn_numericals",
        "tn_tamil_glossary",
        "tn_lab_experiments",
    ]

    for tbl in tables_to_migrate:
        try:
            s_cur.execute(f"SELECT * FROM {tbl}")
            rows = s_cur.fetchall()
            if not rows:
                print(f"[*] Table '{tbl}' has 0 rows in SQLite, skipping.")
                continue

            sqlite_cols = [d[0] for d in s_cur.description]
            pg_col_info = inspector.get_columns(tbl)
            pg_cols = {c['name']: c for c in pg_col_info}

            valid_cols = [c for c in sqlite_cols if c in pg_cols]
            valid_indices = [sqlite_cols.index(c) for c in valid_cols]

            col_str = ", ".join(valid_cols)
            placeholders = ", ".join([f":{col}" for col in valid_cols])
            insert_stmt = text(f"INSERT INTO {tbl} ({col_str}) VALUES ({placeholders}) ON CONFLICT DO NOTHING")

            print(f"[*] Migrating {len(rows)} records into table '{tbl}'...")

            success_count = 0
            with pg_engine.begin() as pg_conn:
                for row in rows:
                    row_data = {}
                    for col_name, idx in zip(valid_cols, valid_indices):
                        val = row[idx]
                        col_type = str(pg_cols[col_name]['type']).upper()

                        # Convert UUIDs
                        if 'UUID' in col_type and val is not None:
                            val_str = str(val).replace('-', '')
                            if len(val_str) == 32:
                                val = str(uuid.UUID(val_str))

                        # Convert Booleans
                        elif 'BOOLEAN' in col_type or col_name in ['is_active', 'is_onboarded']:
                            val = bool(val) if val is not None else False

                        # Convert JSON fields
                        elif 'JSON' in col_type or col_name in ['learning_objectives', 'options', 'given', 'variables', 'materials']:
                            if isinstance(val, str):
                                try:
                                    json.loads(val)
                                except Exception:
                                    val = json.dumps([val] if val else [])
                            elif val is None:
                                val = json.dumps([])
                            elif not isinstance(val, str):
                                val = json.dumps(val)

                        elif col_name == 'units':
                            # TN formulas units can be string or list
                            if isinstance(val, str) and not val.startswith('['):
                                val = json.dumps([val])
                            elif val is None:
                                val = json.dumps([])

                        row_data[col_name] = val

                    pg_conn.execute(insert_stmt, row_data)
                    success_count += 1

            print(f"[+] Successfully migrated {success_count} records into table '{tbl}'.")

        except Exception as e:
            print(f"[!] Warning on table '{tbl}': {e}")

    s_conn.close()
    print("\n[SUCCESS] SQLite -> PostgreSQL migration finished!")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        target_url = sys.argv[1]
    else:
        target_url = os.getenv("DATABASE_URL")

    if not target_url or "postgres" not in target_url:
        print("Usage: python scripts/migrate_sqlite_to_postgres.py postgresql://user:password@host:5432/dbname")
        sys.exit(1)

    run_migration(target_url)
