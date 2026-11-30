"""
Smart Examination Simulator API Routes
======================================
Endpoints for:
  - Generating Tamil Nadu Board Exam papers (15MCQ + 2M + 3M + 5M)
  - Submitting completed exam papers
  - Automatic AI Rubric Evaluation & Marking
  - Fetching previous exams and student report cards
"""

import logging
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.models.user import User
from backend.models.ecosystem import ExamPaper, ExamSubmission
from backend.api.deps import get_current_user
from backend.ai.exam_simulator import exam_simulator

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/exams", tags=["Examinations"])


class GenerateExamRequest(BaseModel):
    student_class: int = 12
    duration_minutes: int = 180
    pattern: str = "TN_BOARD_FULL"


class SubmitExamRequest(BaseModel):
    exam_paper_id: str
    answers: Dict[str, Any]


@router.post("/generate")
async def generate_mock_exam(
    req: GenerateExamRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generates an official-style Tamil Nadu State Board Physics Examination."""
    try:
        paper_data = exam_simulator.generate_exam_paper(
            student_class=req.student_class,
            duration_minutes=req.duration_minutes,
            pattern=req.pattern,
        )

        # Save to database
        db_paper = ExamPaper(
            title=paper_data.get("title", f"Class {req.student_class} Physics Exam"),
            student_class=req.student_class,
            pattern=req.pattern,
            duration_minutes=req.duration_minutes,
            total_marks=paper_data.get("total_marks", 70),
            sections_json=paper_data,
            created_by=current_user.id,
        )
        db.add(db_paper)
        db.commit()
        db.refresh(db_paper)

        return {
            "exam_id": str(db_paper.id),
            "paper": paper_data
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to generate exam: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate examination paper."
        )


@router.post("/submit")
async def submit_and_evaluate_exam(
    req: SubmitExamRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submits student exam responses and triggers automated AI rubric evaluation."""
    import uuid
    try:
        paper_uuid = uuid.UUID(req.exam_paper_id)
        db_paper = db.query(ExamPaper).filter(ExamPaper.id == paper_uuid).first()
        if not db_paper:
            raise HTTPException(status_code=404, detail="Exam paper not found.")

        # Trigger AI Examiner evaluation
        eval_report = exam_simulator.evaluate_submission(
            exam_paper=db_paper.sections_json,
            student_answers=req.answers
        )

        marks = float(eval_report.get("marks_obtained", 0.0))

        # Save submission
        submission = ExamSubmission(
            exam_paper_id=db_paper.id,
            student_id=current_user.id,
            answers_json=req.answers,
            marks_obtained=marks,
            evaluated=True,
            ai_evaluation_report=eval_report,
        )
        db.add(submission)
        db.commit()
        db.refresh(submission)

        # Notify Faculty that student submitted an exam/assignment
        try:
            from backend.api.routes.teacher import notify_teacher_on_completion
            notify_teacher_on_completion(
                db=db,
                student=current_user,
                reference_id=str(submission.id),
                reference_type="exam",
                title=f"📝 {current_user.full_name or current_user.username} Completed Exam",
                message=f"Student in Class {current_user.student_class} scored {marks:.1f}/{db_paper.total_marks} on '{db_paper.title}'.",
                link="/teacher-dashboard"
            )
        except Exception as n_err:
            logger.warning(f"Could not dispatch faculty alert: {n_err}")

        return {
            "submission_id": str(submission.id),
            "marks_obtained": marks,
            "total_marks": db_paper.total_marks,
            "evaluation_report": eval_report,
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error submitting exam: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not evaluate exam submission."
        )


@router.get("/my-history")
async def get_student_exam_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch past exam submissions and performance scores for the student."""
    submissions = (
        db.query(ExamSubmission)
        .filter(ExamSubmission.student_id == current_user.id)
        .order_by(ExamSubmission.submitted_at.desc())
        .limit(20)
        .all()
    )

    history = []
    for s in submissions:
        history.append({
            "submission_id": str(s.id),
            "exam_id": str(s.exam_paper_id),
            "marks_obtained": s.marks_obtained,
            "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None,
            "report_summary": s.ai_evaluation_report.get("feedback_summary") if s.ai_evaluation_report else None,
            "grade": s.ai_evaluation_report.get("grade") if s.ai_evaluation_report else None,
        })
    return {"history": history}

@router.post("/generate-async")
async def generate_exam_background_job(
    req: GenerateExamRequest,
    current_user: User = Depends(get_current_user),
):
    """
    High-Concurrency Offload: Dispatches exam synthesis to background Celery worker.
    Returns immediately with a task_id for non-blocking polling or WebSocket push.
    """
    try:
        from backend.core.celery_app import generate_exam_async
        task = generate_exam_async.delay(
            student_class=req.student_class,
            duration_minutes=req.duration_minutes,
            pattern=req.pattern,
        )
        return {"status": "queued", "task_id": task.id}
    except Exception as e:
        logger.warning(f"Celery queue fallback to inline: {e}")
        paper = exam_simulator.generate_exam_paper(
            student_class=req.student_class,
            duration_minutes=req.duration_minutes,
            pattern=req.pattern,
        )
        return {"status": "completed_inline", "paper": paper}


from fastapi.responses import StreamingResponse
from backend.ai.pdf_generator import exam_pdf_generator


@router.get("/download-pdf/{exam_paper_id}")
def download_exam_pdf(
    exam_paper_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Renders and streams a publication-ready Tamil Nadu Board Exam PDF paper.
    Uses headless ReportLab engine with official typography and spacing.
    """
    paper = db.query(ExamPaper).filter(ExamPaper.id == exam_paper_id).first()
    if not paper:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam paper not found")

    pdf_buffer = exam_pdf_generator.generate_exam_pdf(paper.sections_json or {})
    filename = f"exam_paper_{paper.student_class}_{paper.pattern}_{exam_paper_id[:6]}.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/task-status/{task_id}")
async def get_task_status(task_id: str):
    """Polls background worker status for queued exam generation or evaluation."""
    from celery.result import AsyncResult
    from backend.core.celery_app import celery_app
    res = AsyncResult(task_id, app=celery_app)
    if res.ready():
        return {"ready": True, "successful": res.successful(), "result": res.result}
    return {"ready": False, "status": res.status}
