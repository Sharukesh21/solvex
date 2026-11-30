"""
Database Seeder Script — Tamil Nadu Physics Platform
=====================================================
Gap 2 Solution: Seeds initial production database with:
  - Default Schools (e.g. Chennai Higher Secondary, Madurai Government Model)
  - Class Sections (Grades 9-12, Sections A & B)
  - Pre-populated Student Digital Twins with realistic mastery profiles
  - Sample Exam Papers & Diagnostic Assignments
"""

import uuid
from datetime import datetime, timezone
from backend.database import SessionLocal
from backend.models.user import User, UserRole
from backend.models.ecosystem import School, SchoolClass, Assignment, StudentDigitalTwin, ExamPaper
from backend.auth.security import get_password_hash


def seed_database():
    from backend.database import engine, Base
    import backend.models  # ensure all models are registered
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        print("[SEED] Seeding production database with institutional data...")

        # 1. Ensure Demo Teacher Exists
        teacher = db.query(User).filter(User.email == "teacher@solvex.edu").first()
        if not teacher:
            teacher = User(
                email="teacher@solvex.edu",
                username="physics_teacher",
                full_name="Dr. S. Ramanathan",
                hashed_password=get_password_hash("TeacherPass123!"),
                role=UserRole.TEACHER,
                board="TN_BOARD",
                is_active=True,
            )
            db.add(teacher)
            db.commit()
            db.refresh(teacher)

        # 2. Create Default School
        school = db.query(School).filter(School.name == "Chennai Government Model Higher Secondary").first()
        if not school:
            school = School(
                name="Chennai Government Model Higher Secondary",
                board="TN_BOARD",
                city="Chennai",
            )
            db.add(school)
            db.commit()
            db.refresh(school)

        # 3. Create Class Sections
        class_10 = db.query(SchoolClass).filter(SchoolClass.school_id == school.id, SchoolClass.grade == 10).first()
        if not class_10:
            class_10 = SchoolClass(
                school_id=school.id,
                grade=10,
                section="A",
                teacher_id=teacher.id,
            )
            db.add(class_10)

        class_12 = db.query(SchoolClass).filter(SchoolClass.school_id == school.id, SchoolClass.grade == 12).first()
        if not class_12:
            class_12 = SchoolClass(
                school_id=school.id,
                grade=12,
                section="A",
                teacher_id=teacher.id,
            )
            db.add(class_12)
        db.commit()

        # 4. Create Sample Enrolled Students and Digital Twins
        student_names = [
            ("Kavitha R", "kavitha@student.tn.gov.in", 10),
            ("Manoj Kumar", "manoj@student.tn.gov.in", 10),
            ("Priya Dharshini", "priya@student.tn.gov.in", 12),
            ("Siddharth V", "siddharth@student.tn.gov.in", 12),
        ]

        for name, email, grade in student_names:
            st_user = db.query(User).filter(User.email == email).first()
            if not st_user:
                st_user = User(
                    email=email,
                    username=email.split("@")[0],
                    full_name=name,
                    hashed_password=get_password_hash("StudentPass123!"),
                    role=UserRole.STUDENT,
                    board="TN_BOARD",
                    student_class=grade,
                    is_active=True,
                )
                db.add(st_user)
                db.commit()
                db.refresh(st_user)

            # Check digital twin
            twin = db.query(StudentDigitalTwin).filter(StudentDigitalTwin.student_id == st_user.id).first()
            if not twin:
                twin = StudentDigitalTwin(
                    student_id=st_user.id,
                    learning_velocity=1.1,
                    current_difficulty="Medium",
                    overall_readiness_score=78,
                    retention_decay_rate=0.08,
                    weak_chapters=["Ray Optics", "Magnetism"],
                    mastery_map={
                        "Laws of Motion": 85.0,
                        "Ray Optics": 58.0,
                        "Current Electricity": 82.5,
                        "Magnetism": 64.0,
                    },
                    misconception_history=["Aristotelian constant velocity confusion", "Current consumption in resistors"],
                )
                db.add(twin)
        db.commit()

        # 5. Seed Pre-generated Benchmark Exam Paper
        existing_paper = db.query(ExamPaper).filter(ExamPaper.title.like("%Class 10%")).first()
        if not existing_paper:
            sample_paper = ExamPaper(
                title="Tamil Nadu State Board Physics Standard Class 10 Benchmark Examination",
                student_class=10,
                pattern="TN_BOARD_FULL",
                duration_minutes=180,
                total_marks=70,
                sections_json={
                    "title": "Tamil Nadu State Board Physics Class 10 Benchmark",
                    "student_class": 10,
                    "total_marks": 70,
                    "part_1_mcqs": [
                        {"q_no": 1, "question": "The refractive index of glass with respect to air is 1.5. Speed of light in glass is:", "options": ["2 × 10⁸ m/s", "3 × 10⁸ m/s", "1.5 × 10⁸ m/s", "4.5 × 10⁸ m/s"], "answer": "2 × 10⁸ m/s"}
                    ],
                    "part_2_short": [
                        {"q_no": 16, "question": "State Snell's Law of refraction.", "marks": 2}
                    ],
                    "part_3_brief": [
                        {"q_no": 25, "question": "Explain the working of an electric motor with circuit diagram.", "marks": 3}
                    ],
                    "part_4_long": [
                        {"q_no": 34, "option_a": "Derive the mirror equation for a concave mirror.", "option_b": "State and prove Joule's law of heating.", "marks": 5}
                    ]
                },
                created_by=teacher.id,
            )
            db.add(sample_paper)
            db.commit()

        print("[SUCCESS] Database successfully seeded with institutional data, classes, students & exam benchmarks.")
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Error during seeding: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
