import json
import os
import sys

# Add project root to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from database.postgres.db import SessionLocal, init_db
from database.postgres.models import User

def migrate_users():
    init_db()
    db = SessionLocal()
    
    legacy_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "legacy_data", "users.json")
    
    if not os.path.exists(legacy_path):
        print(f"No legacy users.json found at {legacy_path}")
        return
        
    try:
        with open(legacy_path, "r") as f:
            users_data = json.load(f)
            
        print(f"Found {len(users_data)} users to migrate.")
        
        for username, user_info in users_data.items():
            existing = db.query(User).filter_by(username=username).first()
            if existing:
                continue
                
            new_user = User(
                username=username,
                password_hash=user_info.get("password_hash", ""),
                xp=user_info.get("xp", 0),
                streak=user_info.get("streak", 0)
            )
            db.add(new_user)
            
        db.commit()
        print("Migration successful.")
    except Exception as e:
        print(f"Error during migration: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    migrate_users()
