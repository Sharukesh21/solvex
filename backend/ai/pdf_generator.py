"""
Headless PDF Engine for Exam Papers & Remedial Worksheets
==========================================================
Uses ReportLab to generate official Tamil Nadu State Board formatted
PDF examination papers with standard typography, margins, and marking tables.
"""

import io
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable


class ExamPDFGenerator:
    @staticmethod
    def generate_exam_pdf(paper_data: Dict[str, Any]) -> io.BytesIO:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'ExamTitle',
            parent=styles['Heading1'],
            fontSize=15,
            leading=18,
            alignment=1, # Center
            fontName='Helvetica-Bold',
            textColor=colors.HexColor('#1A1A2E')
        )
        sub_style = ParagraphStyle(
            'ExamSub',
            parent=styles['Normal'],
            fontSize=10,
            leading=13,
            alignment=1,
            fontName='Helvetica',
            textColor=colors.HexColor('#4A4E69')
        )
        section_style = ParagraphStyle(
            'SectionHeader',
            parent=styles['Heading2'],
            fontSize=11,
            leading=14,
            fontName='Helvetica-Bold',
            textColor=colors.HexColor('#22223B')
        )
        q_style = ParagraphStyle(
            'QuestionText',
            parent=styles['Normal'],
            fontSize=9.5,
            leading=13,
            fontName='Helvetica',
            textColor=colors.HexColor('#1F2421')
        )
        opt_style = ParagraphStyle(
            'OptionsText',
            parent=styles['Normal'],
            fontSize=8.5,
            leading=11,
            fontName='Helvetica-Oblique',
            textColor=colors.HexColor('#3D5A80')
        )

        elements = []

        # 1. Header Information
        title = paper_data.get("title", "HIGHER SECONDARY SECOND YEAR EXAMINATION - PHYSICS")
        student_class = paper_data.get("student_class", 12)
        total_marks = paper_data.get("total_marks", 70)
        time_limit = paper_data.get("duration_minutes", 180)

        elements.append(Paragraph("GOVERNMENT OF TAMIL NADU - DEPARTMENT OF SCHOOL EDUCATION", sub_style))
        elements.append(Spacer(1, 4))
        elements.append(Paragraph(title.upper(), title_style))
        elements.append(Spacer(1, 4))
        elements.append(Paragraph(f"<b>Class:</b> {student_class} | <b>Time Allowed:</b> {time_limit // 60} Hours | <b>Maximum Marks:</b> {total_marks}", sub_style))
        elements.append(Spacer(1, 8))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#1A1A2E'), spaceAfter=10))

        # 2. General Instructions Table
        instructions_data = [
            ["General Instructions:", "(i) Check the question paper for fairness of printing."],
            ["", "(ii) Use of Blue or Black ink to write and pencil to draw diagrams."],
            ["", "(iii) Calculator is permitted for complex numerical calculations."]
        ]
        t = Table(instructions_data, colWidths=[110, 410])
        t.setStyle(TableStyle([
            ('FONTNAME', (0,0), (-1,-1), 'Helvetica-Oblique'),
            ('FONTSIZE', (0,0), (-1,-1), 8),
            ('TEXTCOLOR', (0,0), (-1,-1), colors.HexColor('#4A4E69')),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 2),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 10))

        # 3. Render Sections (Part I, Part II, Part III, Part IV)
        # Support both 'sections' format and 'part_1_mcqs', 'part_2_short', etc. format
        sections = paper_data.get("sections")
        if not sections:
            sections = []
            if "part_1_mcqs" in paper_data and paper_data["part_1_mcqs"]:
                sections.append({
                    "name": "PART I - MULTIPLE CHOICE QUESTIONS",
                    "instructions": "Answer all 15 questions. Each carries 1 mark.",
                    "marks": "15 × 1 = 15 Marks",
                    "questions": [
                        {
                            "q_num": q.get("q_no"),
                            "text": q.get("question"),
                            "options": q.get("options"),
                            "marks": 1
                        } for q in paper_data["part_1_mcqs"]
                    ]
                })
            if "part_2_short" in paper_data and paper_data["part_2_short"]:
                sections.append({
                    "name": "PART II - SHORT ANSWER QUESTIONS",
                    "instructions": "Answer any 6 questions. Question 24 is compulsory.",
                    "marks": "6 × 2 = 12 Marks",
                    "questions": [
                        {
                            "q_num": q.get("q_no"),
                            "text": q.get("question"),
                            "marks": q.get("marks", 2)
                        } for q in paper_data["part_2_short"]
                    ]
                })
            if "part_3_brief" in paper_data and paper_data["part_3_brief"]:
                sections.append({
                    "name": "PART III - BRIEF EXPLANATION & DERIVATIONS",
                    "instructions": "Answer any 6 questions. Question 33 is compulsory.",
                    "marks": "6 × 3 = 18 Marks",
                    "questions": [
                        {
                            "q_num": q.get("q_no"),
                            "text": q.get("question"),
                            "marks": q.get("marks", 3)
                        } for q in paper_data["part_3_brief"]
                    ]
                })
            if "part_4_long" in paper_data and paper_data["part_4_long"]:
                long_qs = []
                for q in paper_data["part_4_long"]:
                    q_num = q.get("q_no")
                    opt_a = q.get("option_a", "")
                    opt_b = q.get("option_b", "")
                    long_qs.append({
                        "q_num": q_num,
                        "text": f"(a) {opt_a}<br/><b>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ OR ]</b><br/>(b) {opt_b}",
                        "marks": q.get("marks", 5)
                    })
                sections.append({
                    "name": "PART IV - COMPREHENSIVE ESSAYS & DERIVATIONS",
                    "instructions": "Answer all 5 questions in either / or pattern.",
                    "marks": "5 × 5 = 25 Marks",
                    "questions": long_qs
                })

        for sec in sections:
            sec_name = sec.get("name", "SECTION")
            instructions = sec.get("instructions", "")
            sec_marks = sec.get("marks", "")

            header_text = f"<b>{sec_name}</b>"
            if instructions:
                header_text += f" — <i>{instructions}</i>"
            if sec_marks:
                header_text += f" <font color='#666'>({sec_marks})</font>"
            
            elements.append(Spacer(1, 6))
            elements.append(Paragraph(header_text, section_style))
            elements.append(Spacer(1, 6))

            questions = sec.get("questions", [])
            for q_idx, q in enumerate(questions, start=1):
                q_num = q.get("q_num", q_idx)
                q_text = q.get("text", q.get("question", ""))
                marks = q.get("marks", "")
                marks_label = f"[{marks} Mark{'s' if marks != 1 else ''}]" if marks else ""

                row = f"<b>{q_num}.</b> {q_text} &nbsp; <b><font color='#3D5A80'>{marks_label}</font></b>"
                elements.append(Paragraph(row, q_style))
                elements.append(Spacer(1, 3))

                # Render Options if MCQ
                options = q.get("options")
                if options and isinstance(options, list):
                    opt_str = " &nbsp;&nbsp;&nbsp;&nbsp; ".join([f"({chr(97+i)}) {opt}" for i, opt in enumerate(options)])
                    elements.append(Paragraph(opt_str, opt_style))
                    elements.append(Spacer(1, 4))

        doc.build(elements)
        buffer.seek(0)
        return buffer


exam_pdf_generator = ExamPDFGenerator()
