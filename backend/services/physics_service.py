import os
import json
from typing import Optional, List, Dict, Any

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def _load_json_file(filename: str):
    path = os.path.join(BASE_DIR, filename)
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return None

class PhysicsService:
    @staticmethod
    def get_all_curriculum(student_class: Optional[int] = None) -> List[Dict[str, Any]]:
        """Unified parser supporting Class 6 through 12 TN State Board Physics."""
        results = []
        classes_to_load = [student_class] if student_class else [6, 7, 8, 9, 10, 11, 12]

        for c in classes_to_load:
            if c in [6, 7, 8]:
                data = _load_json_file(f"class-{c}-physics.json") or []
                for idx, ch in enumerate(data):
                    results.append({
                        "id": f"class-{c}-ch-{ch.get('chapter_number', idx+1)}",
                        "student_class": c,
                        "chapter_number": ch.get("chapter_number", idx + 1),
                        "chapter_name": ch.get("chapter_name", f"Chapter {idx+1}"),
                        "learning_objectives": ch.get("learning_objectives", []),
                        "topics": ch.get("topics", []),
                        "key_formulas": ch.get("key_formulas", []),
                    })

            elif c == 9:
                data = _load_json_file("class-9-physics.json") or []
                for idx, ch in enumerate(data):
                    results.append({
                        "id": f"class-9-ch-{ch.get('Chapter', idx+1)}",
                        "student_class": 9,
                        "chapter_number": ch.get("Chapter", idx + 1),
                        "chapter_name": ch.get("Chapter Name", f"Chapter {idx+1}"),
                        "learning_objectives": ch.get("Learning Objectives", []),
                        "topics": ch.get("Topics", []),
                        "key_formulas": ch.get("Formulae", []),
                        "numericals": ch.get("Numericals", []),
                        "question_bank": ch.get("Question Bank", {}),
                    })

            elif c == 10:
                data = _load_json_file("class-10-physics.json") or {}
                chapters = data.get("chapters", [])
                for idx, ch in enumerate(chapters):
                    results.append({
                        "id": f"class-10-ch-{idx+1}",
                        "student_class": 10,
                        "chapter_number": idx + 1,
                        "chapter_name": ch.get("chapter_name", f"Chapter {idx+1}"),
                        "learning_objectives": ch.get("learning_objectives", []),
                        "topics": ch.get("topics", []),
                        "key_formulas": ch.get("formulae", []),
                        "numericals": ch.get("numericals", []),
                        "question_bank": ch.get("questionBank", {}),
                    })

            elif c == 11:
                data = _load_json_file("class-11-physics.json") or {}
                for vol in data.get("volumes", []):
                    for u in vol.get("units", []):
                        unit_num = u.get("unit_number", 1)
                        results.append({
                            "id": f"class-11-unit-{unit_num}",
                            "student_class": 11,
                            "chapter_number": unit_num,
                            "chapter_name": u.get("title", f"Unit {unit_num}"),
                            "learning_objectives": u.get("learning_objectives", []),
                            "topics": u.get("topics", []),
                            "question_bank": u.get("question_bank", {}),
                        })

            elif c == 12:
                for part, fname in [(1, "class-12-physics1.json"), (2, "class-12-physics2.json")]:
                    data = _load_json_file(fname) or {}
                    for idx, u in enumerate(data.get("units", [])):
                        unit_num = u.get("unit_id") or (idx + 1 if part == 1 else idx + 6)
                        results.append({
                            "id": f"class-12-unit-{unit_num}",
                            "student_class": 12,
                            "chapter_number": int(unit_num) if str(unit_num).isdigit() else idx + 1,
                            "chapter_name": u.get("unit_name", f"Unit {unit_num}"),
                            "learning_objectives": u.get("learning_objectives", []),
                            "topics": u.get("topics", []),
                            "numericals": u.get("numericals", []),
                            "question_bank": u.get("question_bank", {}),
                        })

        return results

    @staticmethod
    def list_chapters(db: Any, student_class: Optional[int] = None, skip: int = 0, limit: int = 100) -> List[dict]:
        all_ch = PhysicsService.get_all_curriculum(student_class)
        return all_ch[skip : skip + limit]

    @staticmethod
    def get_chapter_detail(student_class: int, chapter_id: str) -> Optional[dict]:
        chapters = PhysicsService.get_all_curriculum(student_class)
        for ch in chapters:
            if ch["id"] == chapter_id or str(ch["chapter_number"]) == chapter_id:
                return ch
        return None

    @staticmethod
    def list_formulas(db: Any, student_class: Optional[int] = None, chapter_number: Optional[int] = None, keyword: Optional[str] = None, skip: int = 0, limit: int = 50) -> List[dict]:
        from backend.models.content import TNFormula, TNChapter
        query = db.query(TNFormula).join(TNChapter)
        if student_class:
            query = query.filter(TNChapter.student_class == student_class)
        if chapter_number:
            query = query.filter(TNChapter.chapter_number == chapter_number)
        if keyword:
            query = query.filter(TNFormula.formula_name.ilike(f"%{keyword}%"))
        
        formulas = query.offset(skip).limit(limit).all()
        results = []
        for f in formulas:
            results.append({
                "id": str(f.id),
                "formula_name": f.formula_name,
                "formula": f.formula,
                "variables": f.variables or [],
                "units": f.units or [],
                "usage": f.usage or "",
                "chapter_name": f.chapter.chapter_name if f.chapter else "",
                "student_class": f.chapter.student_class if f.chapter else 10
            })
        return results

    @staticmethod
    def list_numericals(db: Any, student_class: Optional[int] = None, chapter_number: Optional[int] = None, keyword: Optional[str] = None, skip: int = 0, limit: int = 50) -> List[dict]:
        from backend.models.content import TNNumerical, TNChapter
        query = db.query(TNNumerical).join(TNChapter)
        if student_class:
            query = query.filter(TNChapter.student_class == student_class)
        if chapter_number:
            query = query.filter(TNChapter.chapter_number == chapter_number)
        if keyword:
            query = query.filter(TNNumerical.question.ilike(f"%{keyword}%"))
        
        numericals = query.offset(skip).limit(limit).all()
        results = []
        for n in numericals:
            results.append({
                "id": str(n.id),
                "question": n.question,
                "difficulty": n.difficulty or "medium",
                "given": n.given or [],
                "formula": n.formula or "",
                "solution": n.solution or "",
                "answer": n.answer or "",
                "chapter_name": n.chapter.chapter_name if n.chapter else "",
                "student_class": n.chapter.student_class if n.chapter else 10
            })
        return results

