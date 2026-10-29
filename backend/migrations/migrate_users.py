import json
import os
import sys
from sqlalchemy.orm import Session
from backend.database import SessionLocal, engine
from backend.models.user import User, UserRole
from backend.models import Base

def migrate_users():
    # Ensure tables are created for migration purposes
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    
    users_file = os.path.join(os.path.dirname(__file__), '../../users.json')
    if not os.path.exists(users_file):
        print(f"Users file not found at {users_file}")
        return

    with open(users_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    count = 0
    for username, details in data.items():
        existing_user = db.query(User).filter(User.username == username).first()
        if existing_user:
            print(f"User {username} already exists, skipping...")
            continue
            
        new_user = User(
            email=f"{username}@example.com", # Generate dummy email since json doesn't have it
            username=username,
            hashed_password=details.get('password', 'unknown'),
            role=UserRole.STUDENT,
            is_active=True
        )
        db.add(new_user)
        count += 1
        
    db.commit()
    print(f"Successfully migrated {count} users.")
    db.close()

if __name__ == "__main__":
    migrate_users()
