"""
Celery Distributed Task Queue & Worker Service
===============================================
Gap 1 Solution: Asynchronous background worker system backed by Redis.
Offloads heavy AI workloads (70-mark Exam Paper Generation, AI Rubric Evaluation,
and Remedial Worksheet Generation) to background workers, preventing Uvicorn
event loop saturation during high-concurrency school exam periods.
"""

import os
import logging
from celery import Celery
from celery.signals import task_failure

logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "solvex_tasks",
    broker=REDIS_URL,
    backend=REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=300,  # 5 minutes maximum for complex AI evaluations
    worker_prefetch_multiplier=1,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
)


@task_failure.connect
def _log_dead_letter(sender=None, task_id=None, exception=None, args=None, kwargs=None, **_extra):
    logger.error(
        "DEAD_LETTER task=%s id=%s exc=%r args=%s",
        getattr(sender, "name", sender),
        task_id,
        exception,
        args,
    )


@celery_app.task(
    name="tasks.generate_exam_async",
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    max_retries=3,
)
def generate_exam_async(self, student_class: int, duration_minutes: int, pattern: str = "TN_BOARD_FULL"):
    """
    Background worker task to generate full 70-mark Tamil Nadu Board exam papers.
    """
    from backend.ai.exam_simulator import exam_simulator
    logger.info(f"[Task {self.request.id}] Generating exam paper for Class {student_class} in background...")
    
    paper = exam_simulator.generate_exam_paper(
        student_class=student_class,
        duration_minutes=duration_minutes,
        pattern=pattern,
    )
    return paper


@celery_app.task(name="tasks.evaluate_submission_async", bind=True)
def evaluate_submission_async(self, exam_paper_json: dict, student_answers_json: dict):
    """
    Background worker task to evaluate student examination submissions with AI rubrics.
    """
    from backend.ai.exam_simulator import exam_simulator
    logger.info(f"[Task {self.request.id}] Evaluating student exam submission in background...")
    
    report = exam_simulator.evaluate_submission(
        exam_paper=exam_paper_json,
        student_answers=student_answers_json,
    )
    return report
