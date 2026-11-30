"""
Bilingual Tamil & English Synchronized Physics Glossary & Pronunciation API
============================================================================
Provides synchronized technical translations, phonetic transcriptions,
and dual-language concept breakdowns for Tamil Nadu State Board students (Classes 6-12).
"""

import os
import json
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Query
from pydantic import BaseModel

bilingual_router = APIRouter(prefix="/bilingual", tags=["Bilingual Tamil + English"])

# Comprehensive curated class-by-class glossary for TN State Board & NEET/JEE
CLASS_GLOSSARY_DATABASE = {
    6: [
        {
            "class_grade": 6,
            "english": "Force",
            "tamil": "விசை",
            "phonetic": "Visai",
            "symbol": "F",
            "definition_en": "A push or pull acting upon an object as a result of its interaction with another object.",
            "definition_ta": "ஒரு பொருளின் மீது மற்றொரு பொருள் ஏற்படுத்தும் தள்ளுதல் அல்லது இழுத்தல் நிகழ்வு விசை எனப்படும்.",
            "unit": "Newton (N)",
            "chapter": "Force and Motion"
        },
        {
            "class_grade": 6,
            "english": "Distance",
            "tamil": "தொலைவு",
            "phonetic": "Tholaivu",
            "symbol": "s",
            "definition_en": "The total length of the actual path traversed by a body, irrespective of direction.",
            "definition_ta": "திசையைக் கருதாமல் இயங்கும் பொருள் கடந்த பாதையின் மொத்த நீளம் தொலைவு ஆகும்.",
            "unit": "Metre (m)",
            "chapter": "Measurements"
        },
        {
            "class_grade": 6,
            "english": "Light",
            "tamil": "ஒளி",
            "phonetic": "Oli",
            "symbol": "c",
            "definition_en": "A form of energy that stimulates the sense of sight and travels in straight lines.",
            "definition_ta": "பார்வை உணர்வை உண்டாக்கும் மற்றும் நேர்க்கோட்டில் செல்லும் ஒரு வகை ஆற்றல் ஒளி ஆகும்.",
            "unit": "Lumen / Candela",
            "chapter": "Light"
        }
    ],
    7: [
        {
            "class_grade": 7,
            "english": "Velocity",
            "tamil": "திசைவேகம்",
            "phonetic": "Thisaivegam",
            "symbol": "v",
            "definition_en": "The rate of change of displacement with respect to time.",
            "definition_ta": "காலத்தைப் பொருத்து ஒரு பொருளின் இடப்பெயர்ச்சி மாறும் வீதம் திசைவேகம் எனப்படும்.",
            "unit": "m s⁻¹",
            "chapter": "Motion"
        },
        {
            "class_grade": 7,
            "english": "Heat",
            "tamil": "வெப்பம்",
            "phonetic": "Veppam",
            "symbol": "Q",
            "definition_en": "A form of thermal energy transferred between systems due to temperature difference.",
            "definition_ta": "வெப்பநிலை வேறுபாட்டின் காரணமாக அமைப்புகளுக்கிடையே மாற்றப்படும் வெப்ப ஆற்றல் ஆகும்.",
            "unit": "Joule (J)",
            "chapter": "Heat and Temperature"
        }
    ],
    8: [
        {
            "class_grade": 8,
            "english": "Pressure",
            "tamil": "அழுத்தம்",
            "phonetic": "Azhutham",
            "symbol": "P",
            "definition_en": "The perpendicular thrust force exerted per unit surface area.",
            "definition_ta": "ஒரு பொருளின் ஓரலகு பரப்பில் செங்குத்தாகச் செயல்படும் விசை அழுத்தம் எனப்படும்.",
            "unit": "Pascal (Pa / N m⁻²)",
            "chapter": "Forces and Pressure"
        },
        {
            "class_grade": 8,
            "english": "Sound",
            "tamil": "ஒலி",
            "phonetic": "Oli (Sound)",
            "symbol": "f",
            "definition_en": "Mechanical vibrations propagating as longitudinal waves through a material medium.",
            "definition_ta": "ஊடகம் ஒன்றின் வழியே நெட்டலைகளாகப் பரவும் அதிர்வுகள் ஒலி எனப்படும்.",
            "unit": "Hertz (Hz)",
            "chapter": "Sound"
        }
    ],
    9: [
        {
            "class_grade": 9,
            "english": "Work Done",
            "tamil": "வேலை",
            "phonetic": "Velai",
            "symbol": "W",
            "definition_en": "The product of the force component in the direction of displacement and magnitude of displacement.",
            "definition_ta": "விசையின் திசையில் ஏற்படும் இடப்பெயர்ச்சியையும் விசையையும் பெருக்கக் கிடைக்கும் அளவு வேலை ஆகும்.",
            "unit": "Joule (J = N m)",
            "chapter": "Work and Energy"
        },
        {
            "class_grade": 9,
            "english": "Gravitational Constant",
            "tamil": "ஈர்ப்பியல் மாறிலி",
            "phonetic": "Eerppiyal Maarili",
            "symbol": "G",
            "definition_en": "The universal proportionality constant relating gravitational force between two unit masses separated by unit distance.",
            "definition_ta": "ஓரலகு தொலைவில் உள்ள இரு ஓரலகு நிறைகளுக்கு இடையேயான ஈர்ப்பு விசையைக் குறிக்கும் உலகளாவிய மாறிலி.",
            "unit": "N m² kg⁻²",
            "chapter": "Gravitation"
        }
    ],
    10: [
        {
            "class_grade": 10,
            "english": "Electric Current",
            "tamil": "மின்னோட்டம்",
            "phonetic": "Minnoattam",
            "symbol": "I",
            "definition_en": "The rate of flow of electric charges across a conductor cross-section (I = q / t).",
            "definition_ta": "ஒரு கடத்தியின் குறுக்குவெட்டுப் பரப்பின் வழியே பாயும் மின்னூட்டங்களின் பாயும் வீதம்.",
            "unit": "Ampere (A)",
            "chapter": "Electricity"
        },
        {
            "class_grade": 10,
            "english": "Refractive Index",
            "tamil": "ஒளிவிலகல் எண்",
            "phonetic": "Oli-vilagal En",
            "symbol": "n",
            "definition_en": "The ratio of speed of light in vacuum (c) to the speed of light in the given medium (v).",
            "definition_ta": "வெற்றிடத்தில் ஒளியின் திசைவேகத்திற்கும் ஊடகத்தில் ஒளியின் திசைவேகத்திற்கும் உள்ள தகவு.",
            "unit": "Dimensionless",
            "chapter": "Optics"
        },
        {
            "class_grade": 10,
            "english": "Focal Length",
            "tamil": "குவியத் தொலைவு",
            "phonetic": "Kuviyath Tholaivu",
            "symbol": "f",
            "definition_en": "The distance between the pole/optical centre of a lens/mirror and its principal focus.",
            "definition_ta": "ஆடி மையம் அல்லது ஒளி மையத்திற்கும் முதன்மைக் குவியத்திற்கும் இடைப்பட்ட தொலைவு.",
            "unit": "Metre (m)",
            "chapter": "Optics"
        }
    ],
    11: [
        {
            "class_grade": 11,
            "english": "Moment of Inertia",
            "tamil": "நிலைமத் திருப்புத்திறன்",
            "phonetic": "Nilaima Thirupputhiran",
            "symbol": "I",
            "definition_en": "The measure of rotational inertia of a body about a specific axis (I = Σ m r²).",
            "definition_ta": "ஒரு சுழலும் பொருளின் சுழற்சி அச்சை பொருத்து சுழல எதிர்க்கும் பண்பு நிலைமத் திருப்புத்திறன் ஆகும்.",
            "unit": "kg m²",
            "chapter": "Rotational Motion"
        },
        {
            "class_grade": 11,
            "english": "Surface Tension",
            "tamil": "பரப்பு இழுவிசை",
            "phonetic": "Parappu Izhuvizhai",
            "symbol": "T",
            "definition_en": "The tangential force acting per unit length on an imaginary line drawn on the liquid surface.",
            "definition_ta": "திரவப் பரப்பில் வரையப்படும் ஓரலகு நீளமுள்ள கற்பனைக் கோட்டின் இருபுறமும் செங்குத்தாகச் செயல்படும் விசை.",
            "unit": "N m⁻¹",
            "chapter": "Properties of Matter"
        },
        {
            "class_grade": 11,
            "english": "Simple Harmonic Motion",
            "tamil": "தனிச் சீரிசை இயக்கம்",
            "phonetic": "Thani Seerisai Iyakkam",
            "symbol": "SHM",
            "definition_en": "Periodic motion where acceleration is directly proportional to displacement and directed towards the mean position.",
            "definition_ta": "முடுக்கமானது இடப்பெயர்ச்சிக்கு நேர்விகிதத்திலும் சமநிலைப் புள்ளியை நோக்கியும் உள்ள காலமுறை இயக்கம்.",
            "unit": "m (amplitude)",
            "chapter": "Oscillations"
        }
    ],
    12: [
        {
            "class_grade": 12,
            "english": "Electric Flux",
            "tamil": "மின்பாயம்",
            "phonetic": "Minpaayam",
            "symbol": "Φ_E",
            "definition_en": "The total number of electric field lines passing normally through a given closed surface (Φ = ∮ E·dA).",
            "definition_ta": "கொடுக்கப்பட்ட ஒரு பரப்புக்கு செங்குத்தாகக் கடந்து செல்லும் மின்புலக் கோடுகளின் மொத்த எண்ணிக்கை.",
            "unit": "N m² C⁻¹ (or V m)",
            "chapter": "Electrostatics"
        },
        {
            "class_grade": 12,
            "english": "Capacitance",
            "tamil": "மின்தேக்குத்திறன்",
            "phonetic": "Mindeakkuthiran",
            "symbol": "C",
            "definition_en": "The ratio of the magnitude of electric charge on either conductor plate to the potential difference between them (C = Q / V).",
            "definition_ta": "மின்கடத்தி ஒன்றில் சேமிக்கப்படும் மின்னூட்ட மதிப்பிற்கும் அதன் மின்னழுத்த வேறுபாட்டிற்கும் உள்ள தகவு.",
            "unit": "Farad (F)",
            "chapter": "Electrostatics"
        },
        {
            "class_grade": 12,
            "english": "Magnetic Dipole Moment",
            "tamil": "காந்த இருமுனைத் திருப்புத்திறன்",
            "phonetic": "Kaantha Irumunai Thirupputhiran",
            "symbol": "pm (or M)",
            "definition_en": "The product of pole strength and magnetic length of the dipole vector (M = qm · 2l).",
            "definition_ta": "காந்தத்தின் முனை வலிமை மற்றும் அதன் காந்த நீளத்தின் பெருக்கற்பலன் காந்த இருமுனைத் திருப்புத்திறன் எனப்படும்.",
            "unit": "A m² (or J T⁻¹)",
            "chapter": "Magnetism & Magnetic Effects of Current"
        },
        {
            "class_grade": 12,
            "english": "Electromagnetic Induction",
            "tamil": "மின்காந்தத் தூண்டல்",
            "phonetic": "Minkaantha Thoondal",
            "symbol": "ε = -dΦ_B/dt",
            "definition_en": "The phenomenon of inducing an electromotive force (EMF) in a circuit whenever magnetic flux linked changes.",
            "definition_ta": "ஒரு சுற்றுடன் தொடர்புடைய காந்தப் பாயத்தில் மாற்றம் ஏற்படும் போது மின் இயக்கு விசை தூண்டப்படும் நிகழ்வு.",
            "unit": "Volt (V)",
            "chapter": "Electromagnetic Induction and Alternating Current"
        },
        {
            "class_grade": 12,
            "english": "Photoelectric Effect",
            "tamil": "ஒளிமின் விளைவு",
            "phonetic": "Olimin Vilaivu",
            "symbol": "hν = Φ₀ + KE_max",
            "definition_en": "The emission of photoelectrons from a clean metallic surface when irradiated with light of suitable frequency.",
            "definition_ta": "பொருத்தமான அதிர்வெண் கொண்ட ஒளி படும்போது உலோகப் பரப்பிலிருந்து எலக்ட்ரான்கள் வெளியேற்றப்படும் நிகழ்வு.",
            "unit": "Electron-volt (eV)",
            "chapter": "Dual Nature of Radiation and Matter"
        }
    ]
}

class TermCreateRequest(BaseModel):
    class_grade: int = 12
    english: str
    tamil: str
    phonetic: str
    symbol: str = ""
    definition_en: str
    definition_ta: str
    unit: str = ""
    chapter: str

@bilingual_router.get("/glossary")
def get_glossary(
    class_grade: Optional[int] = Query(None, description="Class 6 to 12 filter"),
    query: Optional[str] = Query(None, description="Search keyword in English or Tamil")
):
    results = []
    if class_grade and class_grade in CLASS_GLOSSARY_DATABASE:
        results = list(CLASS_GLOSSARY_DATABASE[class_grade])
    else:
        for grade_list in CLASS_GLOSSARY_DATABASE.values():
            results.extend(grade_list)

    if query:
        q = query.strip().lower()
        results = [
            item for item in results
            if q in item["english"].lower()
            or q in item["tamil"].lower()
            or q in item.get("chapter", "").lower()
            or q in item.get("phonetic", "").lower()
        ]

    return results

@bilingual_router.post("/glossary")
def add_glossary_term(term: TermCreateRequest):
    """Allows teachers to add new synchronized Tamil + English terms across Classes 6–12."""
    c_grade = term.class_grade if term.class_grade in range(6, 13) else 12
    if c_grade not in CLASS_GLOSSARY_DATABASE:
        CLASS_GLOSSARY_DATABASE[c_grade] = []

    new_entry = term.dict()
    CLASS_GLOSSARY_DATABASE[c_grade].insert(0, new_entry)
    return {"message": "Glossary term added successfully", "term": new_entry}
