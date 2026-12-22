"""Priority 1: Alembic Migration & Production Readiness Verification Tests."""
from pathlib import Path
from alembic.config import Config
from alembic.script import ScriptDirectory


def test_alembic_head_is_single_linear_revision():
    backend_dir = Path(__file__).resolve().parent.parent
    cfg = Config(str(backend_dir / "alembic.ini"))
    cfg.set_main_option("script_location", str(backend_dir / "migrations"))
    script = ScriptDirectory.from_config(cfg)
    heads = script.get_heads()
    assert len(heads) == 1
    assert heads[0] == "3e01754fb8da"


def test_alembic_migration_file_contains_both_paths():
    backend_dir = Path(__file__).resolve().parent.parent
    mig = (backend_dir / "migrations" / "versions" / "3e01754fb8da_v1_release.py").read_text(encoding="utf-8")
    assert "CREATE EXTENSION IF NOT EXISTS vector" in mig
    assert "batch_alter_table('assignments'" in mig
