import os
import sys
import requests
import json
import time

BASE = "http://127.0.0.1:8000"

def get_auth_token():
    from backend.auth.security import create_access_token
    # Correct usage: pass subject as direct string
    uid_str = '52385e6e-43a1-4108-9c85-039d8a772270'
    return create_access_token(subject=uid_str)

def run_qa_tests():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    results = {}

    print("=== TEST 1: CHAT STREAMING & REASONING (Gemini 3.1) ===")
    t0 = time.time()
    r = requests.post(
        f"{BASE}/api/chat/stream",
        headers=headers,
        json={"message": "Define momentum with formula and units", "mode": "learn"},
        stream=True,
        timeout=30
    )
    first_token_time = None
    chunks = []
    if r.status_code == 200:
        for line in r.iter_lines():
            if line:
                if first_token_time is None:
                    first_token_time = time.time() - t0
                chunks.append(line.decode('utf-8'))
        total_time = time.time() - t0
        full_text = "\n".join(chunks)
        has_thought = "<thought>" in full_text
        has_followups = "<followups>" in full_text
        results["1. Chat Streaming & Reasoning"] = {
            "status": "PASS",
            "first_token_sec": round(first_token_time or 0, 3),
            "total_time_sec": round(total_time, 3),
            "has_thought": has_thought,
            "has_followups": has_followups,
            "chunk_count": len(chunks)
        }
    else:
        results["1. Chat Streaming & Reasoning"] = {"status": "FAIL", "code": r.status_code, "text": r.text}

    print("=== TEST 2: SESSION CREATION & RETRIEVAL ===")
    # Create / append message
    r_msg = requests.post(
        f"{BASE}/api/chat-history/messages",
        headers=headers,
        json={"role": "user", "content": "What is momentum?", "metadata": {"verified": True}}
    )
    saved = r_msg.json() if r_msg.status_code == 200 else {}
    sess_id = saved.get("session_id")
    
    # Retrieve messages
    r_get_msgs = requests.get(f"{BASE}/api/chat-history/sessions/{sess_id}/messages", headers=headers)
    retrieved = r_get_msgs.json() if r_get_msgs.status_code == 200 else []
    
    results["2. Session Persistence"] = {
        "status": "PASS" if len(retrieved) > 0 else "FAIL",
        "session_id": sess_id,
        "message_count": len(retrieved)
    }

    print("=== TEST 3: EXAM PREDICTOR ALGORITHM ===")
    r_pred = requests.post(
        f"{BASE}/api/predictor/calculate",
        headers=headers,
        json={"target_exam": "NEET", "chapter_mastery": {"Electrostatics": 0.85}, "chapter_retention": {"Electrostatics": 0.90}}
    )
    pred_data = r_pred.json() if r_pred.status_code == 200 else {}
    results["3. Exam Readiness Predictor"] = {
        "status": "PASS" if r_pred.status_code == 200 and "predicted_score" in pred_data else "FAIL",
        "predicted_score": pred_data.get("predicted_score"),
        "predicted_percentile": pred_data.get("predicted_percentile")
    }

    print("=== TEST 4: BILINGUAL TAMIL GLOSSARY ===")
    r_bil = requests.get(f"{BASE}/api/bilingual/glossary", headers=headers)
    glossary = r_bil.json() if r_bil.status_code == 200 else []
    results["4. Bilingual Glossary"] = {
        "status": "PASS" if len(glossary) > 0 else "FAIL",
        "terms_count": len(glossary)
    }

    print("=== TEST 5: LEADERBOARD & ELO ENGINE ===")
    r_lead = requests.get(f"{BASE}/api/leaderboard", headers=headers)
    lead_data = r_lead.json() if r_lead.status_code == 200 else []
    results["5. ELO Leaderboard"] = {
        "status": "PASS" if r_lead.status_code == 200 else "FAIL",
        "leaderboard_entries": len(lead_data)
    }

    print("=== TEST 6: STUDY PLANNER ENGINE ===")
    r_plan = requests.get(f"{BASE}/api/study-planner/active", headers=headers)
    results["6. Study Planner Active Schedule"] = {
        "status": "PASS" if r_plan.status_code == 200 else "FAIL",
        "has_active_plan": r_plan.json() is not None if r_plan.status_code == 200 else False
    }

    print("=== TEST 7: SECURITY & UNAUTHORIZED REJECTION ===")
    r_unauth = requests.get(f"{BASE}/api/chat-history/sessions")
    results["7. Security Auth Barrier"] = {
        "status": "PASS" if r_unauth.status_code in (401, 403) else "FAIL",
        "status_code": r_unauth.status_code
    }

    print("\n\nFINAL RIGOROUS TEST RESULTS:")
    print(json.dumps(results, indent=2))

if __name__ == "__main__":
    run_qa_tests()
