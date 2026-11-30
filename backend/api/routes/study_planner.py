import uuid
from typing import List, Optional
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.study_planner import StudyPlan, StudyPlanTask

router = APIRouter(prefix="/study-planner", tags=["AI Study Planner"])


class PlanGenerateRequest(BaseModel):
    target_exam: str  # "TN_BOARD_12", "NEET", "JEE_MAIN"
    total_days: int = 14
    daily_minutes: int = 60


class TaskOut(BaseModel):
    id: str
    day_number: int
    chapter_name: str
    topic_description: str
    estimated_minutes: int
    task_type: str
    is_completed: bool


class PlanOut(BaseModel):
    id: str
    title: str
    target_exam: str
    start_date: date
    end_date: date
    tasks: List[TaskOut]


@router.get("/active", response_model=Optional[PlanOut])
def get_active_plan(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = db.query(StudyPlan).filter(
        StudyPlan.user_id == current_user.id,
        StudyPlan.is_active == True
    ).order_by(StudyPlan.created_at.desc()).first()

    if not plan:
        return None

    tasks = db.query(StudyPlanTask).filter(
        StudyPlanTask.plan_id == plan.id
    ).order_by(StudyPlanTask.day_number.asc()).all()

    return PlanOut(
        id=str(plan.id),
        title=plan.title,
        target_exam=plan.target_exam,
        start_date=plan.start_date,
        end_date=plan.end_date,
        tasks=[
            TaskOut(
                id=str(t.id),
                day_number=t.day_number,
                chapter_name=t.chapter_name,
                topic_description=t.topic_description,
                estimated_minutes=t.estimated_minutes,
                task_type=t.task_type,
                is_completed=t.is_completed
            ) for t in tasks
        ]
    )


@router.post("/generate", response_model=PlanOut)
def generate_study_plan(
    payload: PlanGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Deactivate existing plans
    db.query(StudyPlan).filter(
        StudyPlan.user_id == current_user.id,
        StudyPlan.is_active == True
    ).update({StudyPlan.is_active: False})

    start_d = date.today()
    end_d = start_d + timedelta(days=payload.total_days)

    new_plan = StudyPlan(
        user_id=current_user.id,
        title=f"{payload.target_exam.replace('_', ' ')} Sprint",
        target_exam=payload.target_exam,
        start_date=start_d,
        end_date=end_d,
        is_active=True
    )
    db.add(new_plan)
    db.commit()
    db.refresh(new_plan)

    # Official Tamil Nadu Board & NEET Chapter Weightage with adaptive prioritization
    # Check student bookmarks to identify weak areas for adaptive schedule prioritization
    from backend.models.notes import QuestionBookmark
    weak_chapters = [
        bm.chapter for bm in db.query(QuestionBookmark).filter(
            QuestionBookmark.user_id == current_user.id
        ).all() if bm.chapter
    ]

    base_curriculum = [
        ("Electrostatics", "Coulomb's Law, Dipole & Gauss Theorem (Board Marks: 9/70)", "study", 60),
        ("Electrostatics", "Gauss Law & Capacitor Energy Density Numericals", "mcq_practice", 45),
        ("Current Electricity", "Kirchhoff's Rules, Wheatstone Bridge & Meter Bridge (Board Marks: 10/70)", "study", 60),
        ("Current Electricity", "Potentiometer & Drift Velocity Numerical Mastery", "mcq_practice", 50),
        ("Magnetism & Magnetic Effects", "Biot-Savart Law, Ampere Circuital & Cyclotron", "study", 50),
        ("Magnetism & Magnetic Effects", "Lorentz Force & Moving Coil Galvanometer", "study", 45),
        ("Electromagnetic Induction", "Faraday Law, Lenz Law & AC Generator 5-Marker", "lab", 60),
        ("Alternating Current", "LCR Resonance, Quality Factor & Power Factor", "study", 55),
        ("Ray Optics", "Refraction at Spherical Surfaces & Lens Maker's Formula (Board Marks: 10/70)", "study", 65),
        ("Wave Optics", "Young's Double Slit Proof β = λD/d & Polarization", "mcq_practice", 60),
        ("Dual Nature of Radiation", "Photoelectric Effect, Einstein Equation & de Broglie Waves", "study", 45),
        ("Nuclear Physics", "Mass Defect, Binding Energy Curve & Radioactive Half-Life", "revision", 50),
        ("Atomic Physics", "Bohr Atom Model & Hydrogen Spectral Series", "study", 45),
        ("Semiconductor Electronics", "p-n Junction, Zener Diode & Logic Gate Circuit Analysis", "revision", 55),
    ]

    # Reorder curriculum to front-load topics the student has bookmarked / struggled with
    if weak_chapters:
        prioritized = [item for item in base_curriculum if item[0] in weak_chapters]
        standard = [item for item in base_curriculum if item[0] not in weak_chapters]
        curriculum = prioritized + standard
    else:
        curriculum = base_curriculum

    tasks_out = []
    for day in range(1, payload.total_days + 1):
        idx = (day - 1) % len(curriculum)
        ch, desc, t_type, weighted_mins = curriculum[idx]
        task = StudyPlanTask(
            plan_id=new_plan.id,
            day_number=day,
            chapter_name=ch,
            topic_description=desc,
            estimated_minutes=weighted_mins,
            task_type=t_type,
            is_completed=False
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        tasks_out.append(TaskOut(
            id=str(task.id),
            day_number=task.day_number,
            chapter_name=task.chapter_name,
            topic_description=task.topic_description,
            estimated_minutes=task.estimated_minutes,
            task_type=task.task_type,
            is_completed=task.is_completed
        ))

    return PlanOut(
        id=str(new_plan.id),
        title=new_plan.title,
        target_exam=new_plan.target_exam,
        start_date=new_plan.start_date,
        end_date=new_plan.end_date,
        tasks=tasks_out
    )


@router.patch("/tasks/{task_id}/toggle")
def toggle_task_completion(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        task_uuid = uuid.UUID(task_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid task ID format")

    task = db.query(StudyPlanTask).join(
        StudyPlan, StudyPlanTask.plan_id == StudyPlan.id
    ).filter(
        StudyPlanTask.id == task_uuid,
        StudyPlan.user_id == current_user.id
    ).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    task.is_completed = not task.is_completed
    task.completed_at = datetime.utcnow() if task.is_completed else None
    db.commit()

    return {"status": "success", "id": task_id, "is_completed": task.is_completed}
