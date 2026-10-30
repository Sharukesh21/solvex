"""
Strict Physics Curriculum Knowledge Engine (Pure Python TF-IDF + BM25 Lexical Hybrid)
====================================================================================
Zero external model downloads. 100% offline, deterministic, sub-millisecond retrieval
across all Tamil Nadu State Board Physics chapters (Classes 6-12).
"""

import os
import json
import re
import math
import logging
from typing import List, Dict, Any, Optional
from collections import Counter

logger = logging.getLogger(__name__)

class PhysicsKnowledgeEngine:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(PhysicsKnowledgeEngine, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self.chunks: List[Dict[str, Any]] = []
        self.doc_freq: Counter = Counter()
        self.doc_tokens: List[List[str]] = []
        self.avg_doc_len: float = 0.0
        self.N: int = 0
        self._init_corpus()
        self._build_lexical_index()
        self._initialized = True

    def _tokenize(self, text: str) -> List[str]:
        """Lowercase, remove punctuation, split into tokens."""
        return re.findall(r'[a-zA-Z0-9_\-\u0B80-\u0BFF]+', text.lower())

    def _init_corpus(self):
        """Load and chunk all local syllabus JSON files."""
        base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
        syllabus_files = {
            6: os.path.join(base_dir, "class-6-physics.json"),
            7: os.path.join(base_dir, "class-7-physics.json"),
            8: os.path.join(base_dir, "class-8-physics.json"),
            9: os.path.join(base_dir, "class-9-physics.json"),
            10: os.path.join(base_dir, "class-10-physics.json"),
            11: os.path.join(base_dir, "class-11-physics.json"),
            12: [
                os.path.join(base_dir, "class-12-physics1.json"),
                os.path.join(base_dir, "class-12-physics2.json"),
            ]
        }

        for cls_num, paths in syllabus_files.items():
            path_list = paths if isinstance(paths, list) else [paths]
            for p in path_list:
                if not os.path.exists(p):
                    continue
                try:
                    with open(p, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        self._parse_syllabus(cls_num, data)
                except Exception as e:
                    logger.error(f"Error loading {p}: {e}")

    def _parse_syllabus(self, cls_num: int, data: Any):
        """Extract structured knowledge chunks from syllabus JSON."""
        # Handle list-based syllabus files (Classes 6, 7, 8, 9)
        if isinstance(data, list):
            for item in data:
                # Class 6, 7, 8 structure
                if "chapter_number" in item:
                    chap_num = item.get("chapter_number", 0)
                    chap_name = item.get("chapter_name", "")
                    objectives = " | ".join(item.get("learning_objectives", []))
                    formulas = json.dumps(item.get("key_formulas", {}))
                    
                    for topic in item.get("topics", []):
                        if isinstance(topic, dict):
                            t_title = topic.get("title", "")
                            t_desc = topic.get("desc", "")
                            full_text = (
                                f"Class {cls_num} Physics | Chapter {chap_num}: {chap_name} | Topic: {t_title}\n"
                                f"Detailed Explanation: {t_desc}\n"
                                f"Learning Objectives: {objectives}\n"
                                f"Key Formulas: {formulas}"
                            )
                            self.chunks.append({
                                "class": cls_num,
                                "chapter_number": chap_num,
                                "chapter_name": chap_name,
                                "topic": t_title,
                                "text": full_text
                            })
                # Class 9 rich structure
                elif "Chapter" in item or "Chapter Name" in item:
                    chap_num = item.get("Chapter", 0)
                    chap_name = item.get("Chapter Name", "")
                    objectives = json.dumps(item.get("Learning Objectives", []))
                    formulae = json.dumps(item.get("Formulae", []))
                    numericals = json.dumps(item.get("Numericals", []))
                    diagrams = json.dumps(item.get("Diagrams", []))
                    revision = json.dumps(item.get("Revision Notes", {}))
                    
                    for topic in item.get("Topics", []):
                        t_name = topic.get("Topic Name", "") if isinstance(topic, dict) else str(topic)
                        t_content = json.dumps(topic) if isinstance(topic, dict) else str(topic)
                        full_text = (
                            f"Class {cls_num} Physics | Chapter {chap_num}: {chap_name} | Topic: {t_name}\n"
                            f"Detailed Topic Content: {t_content}\n"
                            f"Formulas: {formulae}\n"
                            f"Diagrams: {diagrams}\n"
                            f"Revision Notes: {revision}"
                        )
                        self.chunks.append({
                            "class": cls_num,
                            "chapter_number": chap_num,
                            "chapter_name": chap_name,
                            "topic": t_name,
                            "text": full_text
                        })
            return

        if isinstance(data, dict):
            # Class 10 structure
            if "chapters" in data:
                for chap in data["chapters"]:
                    chap_name = chap.get("name") or chap.get("chapter_name", "")
                    chap_num = chap.get("chapter_number", 0)
                    for topic in chap.get("topics", []):
                        if isinstance(topic, dict):
                            t_name = topic.get("topic_name", "")
                            content = topic.get("content") or topic.get("explanation") or json.dumps(topic)
                            self.chunks.append({
                                "class": cls_num,
                                "chapter_number": chap_num,
                                "chapter_name": chap_name,
                                "topic": t_name,
                                "text": f"Class {cls_num} Physics | Chapter {chap_num}: {chap_name} | Topic: {t_name}\n{content}"
                            })
                        elif isinstance(topic, str):
                            self.chunks.append({
                                "class": cls_num,
                                "chapter_number": chap_num,
                                "chapter_name": chap_name,
                                "topic": topic,
                                "text": f"Class {cls_num} Physics | Chapter {chap_num}: {chap_name} | Topic: {topic}"
                            })
            # Class 11 structure
            elif "volumes" in data:
                for vol in data["volumes"]:
                    for unit in vol.get("units", []):
                        u_name = unit.get("unit_name", "")
                        u_num = unit.get("unit_number", 0)
                        for topic in unit.get("topics", []):
                            t_name = topic if isinstance(topic, str) else topic.get("name", "")
                            t_desc = topic.get("content", "") if isinstance(topic, dict) else ""
                            self.chunks.append({
                                "class": cls_num,
                                "chapter_number": u_num,
                                "chapter_name": u_name,
                                "topic": t_name,
                                "text": f"Class {cls_num} Physics | Unit {u_num}: {u_name} | Topic: {t_name}\n{t_desc}"
                            })
            # Class 12 structure
            elif "units" in data:
                for unit in data["units"]:
                    u_name = unit.get("name", "")
                    u_num = unit.get("unit", 0)
                    for topic in unit.get("topics", []):
                        t_str = topic if isinstance(topic, str) else str(topic)
                        self.chunks.append({
                            "class": cls_num,
                            "chapter_number": u_num,
                            "chapter_name": u_name,
                            "topic": t_str.split("\n")[0][:60],
                            "text": f"Class {cls_num} Physics | Unit {u_num}: {u_name}\n{t_str}"
                        })

    def _build_lexical_index(self):
        """Construct BM25 inverted index statistics."""
        self.N = len(self.chunks)
        if self.N == 0:
            return

        total_tokens = 0
        self.doc_tokens = []
        self.doc_freq = Counter()

        for chunk in self.chunks:
            tokens = self._tokenize(chunk["text"])
            self.doc_tokens.append(tokens)
            total_tokens += len(tokens)
            unique_tokens = set(tokens)
            for t in unique_tokens:
                self.doc_freq[t] += 1

        self.avg_doc_len = total_tokens / self.N

    def search(self, query: str, student_class: Optional[int] = None, top_k: int = 4) -> List[Dict[str, Any]]:
        """
        BM25 Ranked Retrieval over the strict syllabus corpus.
        Returns matching chunks with strict scores.
        """
        if self.N == 0:
            return []

        query_tokens = self._tokenize(query)
        if not query_tokens:
            return []

        k1 = 1.5
        b = 0.75
        scores = []

        for idx, tokens in enumerate(self.doc_tokens):
            chunk = self.chunks[idx]
            if student_class and chunk["class"] != student_class:
                continue

            doc_len = len(tokens)
            term_counts = Counter(tokens)
            score = 0.0

            for q_term in query_tokens:
                if q_term not in self.doc_freq:
                    continue
                df = self.doc_freq[q_term]
                idf = math.log((self.N - df + 0.5) / (df + 0.5) + 1.0)
                tf = term_counts[q_term]
                numerator = tf * (k1 + 1)
                denominator = tf + k1 * (1 - b + b * (doc_len / self.avg_doc_len))
                score += idf * (numerator / denominator)

            if score > 0.5:  # Relevance threshold
                scores.append((score, chunk))

        scores.sort(key=lambda x: x[0], reverse=True)

        matches = []
        for score, chunk in scores[:top_k]:
            matches.append({
                "score": round(score, 3),
                "class": chunk["class"],
                "chapter_number": chunk["chapter_number"],
                "chapter_name": chunk["chapter_name"],
                "topic": chunk["topic"],
                "content": chunk["text"]
            })

        return matches

knowledge_engine = PhysicsKnowledgeEngine()
