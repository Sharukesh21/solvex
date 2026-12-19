# Part 4 — Database (Chapters 33–42)

- **Ch 33–38 (SQL, PostgreSQL, SQLAlchemy, Alembic)**:
  - Hosted on **Supabase PostgreSQL** (`ap-south-1` pooler).
  - Core tables: `users`, `chat_sessions`, `chat_messages`, `tn_chapters` (108), `tn_topics` (726), `tn_formulas` (198), `tn_questions` (2,415), `tn_numericals` (380), `notifications`, `player_ratings`.
  - Migrations: `docker-entrypoint.sh` runs `alembic -c backend/alembic.ini upgrade head` (fails fast on error).
- **Ch 39–42 (`pgvector`, Redis, Security & Performance)**:
  - `ChatSession.user_id == u_uuid` strictly enforced in `chat_history.py`.
  - `battle_engine.py` casts `q.options` to `TEXT` (`length(CAST(q.options AS TEXT)) > 2`) for PostgreSQL compatibility.
