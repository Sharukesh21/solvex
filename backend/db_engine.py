import sqlite3
import json
import os
import time
import uuid
from datetime import datetime

DB_PATH = "data/student_os.db"
LEGACY_JSON_PATH = "data/users.json"

# Thread-safe Streamlit cache
import streamlit as st

@st.cache_resource
def _get_users_cache():
    return {"data": None, "timestamp": 0}

def _get_active_username():
    """Returns the active username if running within a Streamlit session context."""
    try:
        import streamlit as st
        if hasattr(st, "session_state") and st.session_state and "username" in st.session_state:
            return st.session_state.username
    except Exception:
        pass
    return None

def get_postgres_connection():
    """Attempts to establish a connection to PostgreSQL using environment variables."""
    db_url = os.getenv("DATABASE_URL")
    if db_url:
        try:
            import psycopg2
            # Use a short timeout so we fail fast and don't block the UI if DB is offline
            conn = psycopg2.connect(db_url, connect_timeout=3)
            return conn
        except Exception as e:
            print(f"⚠️ Failed to connect to PostgreSQL via DATABASE_URL: {e}")
            
    # Try separate environment variables
    pg_host = os.getenv("PGHOST") or os.getenv("POSTGRES_HOST")
    pg_user = os.getenv("PGUSER") or os.getenv("POSTGRES_USER")
    pg_pass = os.getenv("PGPASSWORD") or os.getenv("POSTGRES_PASSWORD")
    pg_db = os.getenv("PGDATABASE") or os.getenv("POSTGRES_DB")
    pg_port = os.getenv("PGPORT") or os.getenv("POSTGRES_PORT") or "5432"
    
    if pg_host and pg_user and pg_pass and pg_db:
        try:
            import psycopg2
            conn = psycopg2.connect(
                host=pg_host,
                user=pg_user,
                password=pg_pass,
                database=pg_db,
                port=pg_port,
                connect_timeout=3
            )
            return conn
        except Exception as e:
            print(f"⚠️ Failed to connect to PostgreSQL via PGHOST: {e}")
            
    return None

def init_db():
    """Initializes the database schema (PostgreSQL or SQLite) and performs automatic migration from SQLite/JSON if PostgreSQL is empty."""
    conn_pg = get_postgres_connection()
    if conn_pg:
        try:
            cursor = conn_pg.cursor()
            
            # Create users table with structured stats columns
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id UUID PRIMARY KEY,
                    username VARCHAR(255) UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    stats_json TEXT,
                    history_json TEXT,
                    xp INTEGER DEFAULT 0,
                    level INTEGER DEFAULT 1,
                    streak INTEGER DEFAULT 0,
                    coins INTEGER DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            # Create structured quiz attempts table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS quiz_attempts (
                    id UUID PRIMARY KEY,
                    username VARCHAR(255) REFERENCES users(username) ON DELETE CASCADE,
                    chapter VARCHAR(255),
                    score INTEGER,
                    accuracy REAL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            # Create structured battles table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS battles (
                    id UUID PRIMARY KEY,
                    player1 VARCHAR(255) REFERENCES users(username) ON DELETE CASCADE,
                    player2 VARCHAR(255),
                    winner VARCHAR(255),
                    score1 INTEGER,
                    score2 INTEGER,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            # Create structured memory events table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS memory_events (
                    id UUID PRIMARY KEY,
                    username VARCHAR(255) REFERENCES users(username) ON DELETE CASCADE,
                    topic VARCHAR(255),
                    retention_score REAL,
                    forgetting_curve REAL,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            conn_pg.commit()
            
            # Check if PostgreSQL is empty, perform migration from SQLite or legacy JSON
            cursor.execute("SELECT COUNT(*) FROM users")
            count = cursor.fetchone()[0]
            if count == 0:
                print("🔄 PostgreSQL is empty. Checking for SQLite/JSON data to migrate...")
                users_data = {}
                
                # Try SQLite first, then JSON fallback
                if os.path.exists(DB_PATH):
                    try:
                        conn_sl = sqlite3.connect(DB_PATH)
                        conn_sl.row_factory = sqlite3.Row
                        cur_sl = conn_sl.cursor()
                        cur_sl.execute("SELECT username, password_hash, stats_json, history_json FROM users")
                        rows = cur_sl.fetchall()
                        for row in rows:
                            users_data[row["username"]] = {
                                "password": row["password_hash"],
                                "stats": json.loads(row["stats_json"]) if row["stats_json"] else {},
                                "history": json.loads(row["history_json"]) if row["history_json"] else []
                            }
                        conn_sl.close()
                        print(f"📦 Loaded {len(users_data)} users from local SQLite for migration.")
                    except Exception as e:
                        print(f"⚠️ Failed to load from SQLite for migration: {e}")
                        
                if not users_data and os.path.exists(LEGACY_JSON_PATH):
                    try:
                        with open(LEGACY_JSON_PATH, "r", encoding="utf-8") as f:
                            users_data = json.load(f)
                        print(f"📦 Loaded {len(users_data)} users from legacy JSON for migration.")
                    except Exception as e:
                        print(f"⚠️ Failed to load from legacy JSON for migration: {e}")
                
                # Migrate records to PostgreSQL
                if users_data:
                    for uname, udata in users_data.items():
                        password = udata.get("password", "")
                        stats = udata.get("stats", {})
                        history = udata.get("history", [])
                        xp = stats.get("xp", 0)
                        level = stats.get("level", 1)
                        streak = stats.get("streak", 0)
                        coins = stats.get("coins", 0)
                        user_id = str(uuid.uuid4())
                        
                        # Upsert user row
                        cursor.execute(
                            """INSERT INTO users (id, username, password_hash, stats_json, history_json, xp, level, streak, coins)
                               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                               ON CONFLICT (username) DO NOTHING""",
                            (user_id, uname, password, json.dumps(stats, ensure_ascii=False), json.dumps(history, ensure_ascii=False), xp, level, streak, coins)
                        )
                        
                        # Migrate quiz attempts
                        for quiz in stats.get("quiz_history", []):
                            q_id = str(uuid.uuid4())
                            q_date = quiz.get("date")
                            try:
                                created_at = datetime.fromisoformat(q_date)
                            except Exception:
                                created_at = datetime.now()
                            cursor.execute(
                                """INSERT INTO quiz_attempts (id, username, chapter, score, accuracy, created_at)
                                   VALUES (%s, %s, %s, %s, %s, %s)
                                   ON CONFLICT DO NOTHING""",
                                (q_id, uname, quiz.get("topic"), quiz.get("score", 0), quiz.get("accuracy", 0.0), created_at)
                            )
                            
                        # Migrate memory events
                        for memory in stats.get("cognitive_profile", {}).get("revision_tracker", []):
                            m_id = str(uuid.uuid4())
                            m_date = memory.get("last_revised")
                            try:
                                timestamp = datetime.fromisoformat(m_date)
                            except Exception:
                                timestamp = datetime.now()
                            cursor.execute(
                                """INSERT INTO memory_events (id, username, topic, retention_score, forgetting_curve, timestamp)
                                   VALUES (%s, %s, %s, %s, %s, %s)
                                   ON CONFLICT DO NOTHING""",
                                (m_id, uname, memory.get("chapter"), memory.get("retention_score", 0.0), memory.get("decay_rate", 1.5), timestamp)
                            )
                            
                    conn_pg.commit()
                    print("🎉 Successfully migrated database to PostgreSQL! Stage 1 complete.")
            cursor.close()
            conn_pg.close()
            return
        except Exception as e:
            print(f"⚠️ PostgreSQL initialization/migration failed: {e}. Falling back to SQLite.")
            if conn_pg:
                conn_pg.close()

    # SQLite Fallback DB initialization
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Enable WAL mode for high-concurrency read/write operations
    cursor.execute("PRAGMA journal_mode=WAL;")
    
    # Create USERS table with structured columns
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password_hash TEXT,
            stats_json TEXT,
            history_json TEXT
        )
    """)
    conn.commit()
    
    # Auto-migrate legacy JSON database if SQLite is empty
    if os.path.exists(LEGACY_JSON_PATH) and cursor.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        try:
            with open(LEGACY_JSON_PATH, "r", encoding="utf-8") as f:
                legacy_data = json.load(f)
            
            for uname, udata in legacy_data.items():
                password = udata.get("password", "")
                stats = udata.get("stats", {})
                history = udata.get("history", [])
                
                cursor.execute(
                    "INSERT OR REPLACE INTO users (username, password_hash, stats_json, history_json) VALUES (?, ?, ?, ?)",
                    (uname, password, json.dumps(stats, ensure_ascii=False), json.dumps(history, ensure_ascii=False))
                )
            conn.commit()
            print("🎉 Legacy JSON Database migrated to SQLite successfully!")
        except Exception as e:
            print(f"⚠️ Auto-migration failed: {e}")
            
    conn.close()

def load_users():
    """Reads all users from the database (PostgreSQL or SQLite) with high-speed in-memory RAM caching and optional FastAPI proxying."""
    now = time.time()
    try:
        cache = _get_users_cache()
    except Exception:
        cache = {"data": None, "timestamp": 0}
    
    if cache["data"] is not None and (now - cache["timestamp"]) <= 2.0:
        return cache["data"]
        
    import sys
    is_streamlit = any("streamlit" in arg or "stdbot" in arg or "hub_engine" in arg for arg in sys.argv)
    
    # In Streamlit mode, try to proxy via the FastAPI backend REST API
    if is_streamlit:
        try:
            import requests
            # 0.25 second timeout on localhost
            res = requests.get("http://127.0.0.1:8000/api/users", timeout=0.25)
            if res.status_code == 200:
                cache["data"] = res.json()
                cache["timestamp"] = now
                return cache["data"]
        except Exception:
            # Graceful fallback to local DB if backend is offline
            pass

    users_dict = {}
    
    # Try PostgreSQL first
    conn_pg = get_postgres_connection()
    if conn_pg:
        try:
            cursor = conn_pg.cursor()
            cursor.execute("SELECT username, password_hash, stats_json, history_json FROM users")
            rows = cursor.fetchall()
            for row in rows:
                username = row[0]
                password_hash = row[1]
                stats_json = row[2]
                history_json = row[3]
                try:
                    stats = json.loads(stats_json) if stats_json else {}
                except Exception:
                    stats = {}
                try:
                    history = json.loads(history_json) if history_json else []
                except Exception:
                    history = []
                
                users_dict[username] = {
                    "password": password_hash,
                    "stats": stats,
                    "history": history
                }
            cursor.close()
            conn_pg.close()
            cache["data"] = users_dict
            cache["timestamp"] = now
            return users_dict
        except Exception as e:
            print(f"⚠️ PostgreSQL load_users failed: {e}. Falling back to SQLite.")
            if conn_pg:
                conn_pg.close()

    # Fallback to SQLite
    init_db()
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT username, password_hash, stats_json, history_json FROM users")
        rows = cursor.fetchall()
        
        for row in rows:
            username = row["username"]
            try:
                stats = json.loads(row["stats_json"]) if row["stats_json"] else {}
            except Exception:
                stats = {}
            try:
                history = json.loads(row["history_json"]) if row["history_json"] else []
            except Exception:
                history = []
                
            users_dict[username] = {
                "password": row["password_hash"],
                "stats": stats,
                "history": history
            }
        conn.close()
        cache["data"] = users_dict
        cache["timestamp"] = now
    except Exception as e:
        if cache["data"] is not None:
            return cache["data"]
        return {}
        
    return cache.get("data", {})

def save_users(users):
    """Saves the users dataset. Optimizes database locking by only updating the active user row if context is available."""
    try:
        cache = _get_users_cache()
        cache["data"] = users
        cache["timestamp"] = time.time()
    except Exception:
        pass
    
    import sys
    is_streamlit = any("streamlit" in arg or "stdbot" in arg or "hub_engine" in arg for arg in sys.argv)
    
    # In Streamlit mode, try to proxy via the FastAPI backend REST API
    if is_streamlit:
        try:
            import requests
            res = requests.post("http://127.0.0.1:8000/api/users/save", json=users, timeout=0.25)
            if res.status_code == 200:
                return
        except Exception:
            # Fall back to local DB write if backend is offline
            pass

    active_user = _get_active_username()

    # Try PostgreSQL first
    conn_pg = get_postgres_connection()
    if conn_pg:
        try:
            cursor = conn_pg.cursor()
            
            # Determine which users to save to eliminate race conditions
            users_to_save = {}
            if active_user and active_user in users:
                users_to_save[active_user] = users[active_user]
            else:
                users_to_save = users
                
            for username, udata in users_to_save.items():
                password = udata.get("password", "")
                stats = udata.get("stats", {})
                history = udata.get("history", [])
                xp = stats.get("xp", 0)
                level = stats.get("level", 1)
                streak = stats.get("streak", 0)
                coins = stats.get("coins", 0)
                
                # Retrieve existing UUID if present to avoid breaking foreign key constraints
                cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
                row = cursor.fetchone()
                user_id = row[0] if row else str(uuid.uuid4())
                
                # Upsert user row
                cursor.execute(
                    """INSERT INTO users (id, username, password_hash, stats_json, history_json, xp, level, streak, coins)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                       ON CONFLICT (username) DO UPDATE SET
                           password_hash = EXCLUDED.password_hash,
                           stats_json = EXCLUDED.stats_json,
                           history_json = EXCLUDED.history_json,
                           xp = EXCLUDED.xp,
                           level = EXCLUDED.level,
                           streak = EXCLUDED.streak,
                           coins = EXCLUDED.coins""",
                    (user_id, username, password, json.dumps(stats, ensure_ascii=False), json.dumps(history, ensure_ascii=False), xp, level, streak, coins)
                )
                
                # Sync structured quiz attempts table
                cursor.execute("DELETE FROM quiz_attempts WHERE username = %s", (username,))
                for quiz in stats.get("quiz_history", []):
                    q_id = str(uuid.uuid4())
                    q_date = quiz.get("date")
                    try:
                        created_at = datetime.fromisoformat(q_date)
                    except Exception:
                        created_at = datetime.now()
                    cursor.execute(
                        """INSERT INTO quiz_attempts (id, username, chapter, score, accuracy, created_at)
                           VALUES (%s, %s, %s, %s, %s, %s)""",
                        (q_id, username, quiz.get("topic"), quiz.get("score", 0), quiz.get("accuracy", 0.0), created_at)
                    )
                    
                # Sync structured memory events table
                cursor.execute("DELETE FROM memory_events WHERE username = %s", (username,))
                for memory in stats.get("cognitive_profile", {}).get("revision_tracker", []):
                    m_id = str(uuid.uuid4())
                    m_date = memory.get("last_revised")
                    try:
                        timestamp = datetime.fromisoformat(m_date)
                    except Exception:
                        timestamp = datetime.now()
                    cursor.execute(
                        """INSERT INTO memory_events (id, username, topic, retention_score, forgetting_curve, timestamp)
                           VALUES (%s, %s, %s, %s, %s, %s)""",
                        (m_id, username, memory.get("chapter"), memory.get("retention_score", 0.0), memory.get("decay_rate", 1.5), timestamp)
                    )
                    
            conn_pg.commit()
            cursor.close()
            conn_pg.close()
            
            # Keep legacy JSON in sync in the background
            try:
                with open(LEGACY_JSON_PATH, "w", encoding="utf-8") as f:
                    json.dump(users, f, indent=2, ensure_ascii=False)
            except Exception:
                pass
            return
        except Exception as e:
            print(f"⚠️ PostgreSQL save_users failed: {e}. Falling back to SQLite.")
            if conn_pg:
                conn_pg.close()

    # Fallback to local SQLite write with transactional safety
    init_db()
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("PRAGMA journal_mode=WAL;")
        
        # Determine which users to save
        users_to_save = {}
        if active_user and active_user in users:
            users_to_save[active_user] = users[active_user]
        else:
            users_to_save = users
            
        for username, udata in users_to_save.items():
            password = udata.get("password", "")
            stats = udata.get("stats", {})
            history = udata.get("history", [])
            
            cursor.execute(
                "INSERT OR REPLACE INTO users (username, password_hash, stats_json, history_json) VALUES (?, ?, ?, ?)",
                (username, password, json.dumps(stats, ensure_ascii=False), json.dumps(history, ensure_ascii=False))
            )
        conn.commit()
        conn.close()
        
        # Keep legacy JSON in sync in the background so no other components break
        try:
            with open(LEGACY_JSON_PATH, "w", encoding="utf-8") as f:
                json.dump(users, f, indent=2, ensure_ascii=False)
        except Exception:
            pass
            
    except Exception as e:
        import streamlit as st
        st.error(f"❌ Failed to persist database changes to SQLite: {e}")
