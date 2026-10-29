# Design Document — Rich Media & Personalization

## Overview

This document describes the architecture and implementation plan for adding rich media rendering and personalization features to the PhysicsAI Streamlit chatbot (`stdbot.py`). All changes are confined to a single-file Streamlit application backed by a local `users.json` store.

The design is organized into eight functional areas matching the requirements:

1. LaTeX Math Rendering
2. Syntax-Highlighted Code Blocks
3. YouTube Video Suggestions
4. Inline Physics Diagrams
5. User Preferences
6. Learning Progress Tracking
7. Personalized Topic Recommendations
8. Custom Study Notes on Bookmarks

---

## Architecture

### High-Level Structure

The app remains a single Streamlit file (`stdbot.py`). New functionality is introduced as pure Python helper functions and thin rendering wrappers that are called from the existing chat display loop and sidebar. No new files are strictly required except optional static image assets for diagrams.

```
stdbot.py
├── Constants & Config
│   ├── TOPICS list (extended with default queries)
│   ├── DIAGRAM_MAP  (keyword → image URL/path)
│   └── DEFAULT_PREFERENCES / DEFAULT_PROGRESS
├── User DB Helpers (extended)
│   ├── register_user()      ← adds preferences + progress
│   ├── login_user()         ← migrates missing fields
│   ├── save_preferences()
│   ├── save_progress()
│   └── save_bookmark_note()
├── Rich Media Renderers
│   ├── parse_segments(text) → list[Segment]
│   └── render_response(text)
├── YouTube Fetcher
│   └── fetch_youtube_video(query) → video_id | None
├── Diagram Renderer
│   └── render_diagrams(text)
├── Recommendation Engine
│   └── get_recommendations(topics_studied) → list[str]
├── CSS / Theme Injection
│   └── apply_theme(preferences)
└── Streamlit UI
    ├── Auth page (unchanged)
    ├── Sidebar
    │   ├── Preferences panel
    │   ├── Progress summary
    │   ├── Suggested for You
    │   ├── Quick Topics
    │   ├── Recent Chats
    │   └── Bookmarks (with notes)
    └── Main chat area
        └── render_response() called for every assistant message
```

---

## Component Designs

### 1. Segment Parser (`parse_segments`)

The core of the rich media rendering pipeline. It converts a raw AI response string into an ordered list of typed segments.

**Segment types:**

```python
from dataclasses import dataclass
from typing import Literal

@dataclass
class Segment:
    kind: Literal["text", "display_math", "inline_math", "code"]
    content: str          # raw inner content (without delimiters)
    language: str = ""    # only for kind="code"
```

**Parsing algorithm (single-pass regex):**

```python
import re

# Pattern priority: display math > code block > inline math
SEGMENT_RE = re.compile(
    r'(\$\$[\s\S]*?\$\$'       # display math  $$...$$
    r'|```(\w*)\n([\s\S]*?)```' # fenced code   ```lang\n...\n```
    r'|\$[^\$\n]+?\$)',         # inline math   $...$
    re.MULTILINE
)

def parse_segments(text: str) -> list[Segment]:
    segments = []
    last = 0
    for m in SEGMENT_RE.finditer(text):
        if m.start() > last:
            segments.append(Segment("text", text[last:m.start()]))
        raw = m.group(0)
        if raw.startswith("$$"):
            segments.append(Segment("display_math", raw[2:-2].strip()))
        elif raw.startswith("```"):
            lang = m.group(2) or "text"
            segments.append(Segment("code", m.group(3), language=lang))
        else:
            segments.append(Segment("inline_math", raw[1:-1].strip()))
        last = m.end()
    if last < len(text):
        segments.append(Segment("text", text[last:]))
    return segments
```

**Invariant:** Joining all segment contents (with their original delimiters re-added) reconstructs the original string. This is verified by the round-trip correctness property.

---

### 2. Response Renderer (`render_response`)

Iterates over segments and dispatches to the appropriate Streamlit widget:

```python
def render_response(text: str):
    for seg in parse_segments(text):
        if seg.kind == "text":
            if seg.content.strip():
                st.markdown(seg.content)
        elif seg.kind in ("display_math", "inline_math"):
            st.latex(seg.content)
        elif seg.kind == "code":
            st.code(seg.content, language=seg.language)
    render_diagrams(text)
```

This function replaces every `st.markdown(msg["content"])` call for assistant messages in both the live chat loop and the history replay loop.

---

### 3. YouTube Fetcher

Uses the YouTube Data API v3 `search.list` endpoint. The API key is stored in `st.secrets` or as a constant (same pattern as the Gemini key).

**Query extraction:** A simple heuristic — take the first sentence of the AI response, strip punctuation, and append "physics" if not already present.

```python
import urllib.request, urllib.parse, json as _json

@st.cache_data(show_spinner=False)
def fetch_youtube_video(query: str) -> str | None:
    """Returns a YouTube video ID or None on failure/no results."""
    YT_API_KEY = st.secrets.get("YOUTUBE_API_KEY", "")
    if not YT_API_KEY:
        return None
    params = urllib.parse.urlencode({
        "part": "snippet",
        "q": query,
        "type": "video",
        "maxResults": 1,
        "key": YT_API_KEY,
    })
    url = f"https://www.googleapis.com/youtube/v3/search?{params}"
    try:
        with urllib.request.urlopen(url, timeout=5) as resp:
            data = _json.loads(resp.read())
        items = data.get("items", [])
        if items:
            return items[0]["id"]["videoId"]
    except Exception:
        pass
    return None

def render_youtube(text: str, show_videos: bool = True):
    if not show_videos:
        return
    query = extract_yt_query(text)
    video_id = fetch_youtube_video(query)
    if video_id:
        embed_html = f"""
        <iframe width="100%" height="315"
            src="https://www.youtube.com/embed/{video_id}"
            frameborder="0" allowfullscreen>
        </iframe>"""
        st.components.v1.html(embed_html, height=320)

def extract_yt_query(text: str) -> str:
    first_sentence = re.split(r'[.!?\n]', text.strip())[0]
    clean = re.sub(r'[^a-zA-Z0-9 ]', '', first_sentence).strip()
    if "physics" not in clean.lower():
        clean += " physics"
    return clean[:100]
```

`@st.cache_data` provides session-scoped caching keyed on the query string, satisfying Requirement 3.5.

---

### 4. Diagram Renderer

A static keyword-to-image mapping. Images can be URLs (no local assets required) or local paths.

```python
DIAGRAM_MAP: dict[str, str] = {
    "circuit diagram":     "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Series_circuit.svg/320px-Series_circuit.svg.png",
    "ray diagram":         "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Concave_mirror_diagram.svg/320px-Concave_mirror_diagram.svg.png",
    "wave diagram":        "https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Simple_harmonic_motion_animation.gif/320px-Simple_harmonic_motion_animation.gif",
    "energy band diagram": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Semiconductor_band_structure_%28lots_of_bands%29.svg/320px-Semiconductor_band_structure_%28lots_of_bands%29.svg.png",
}

def render_diagrams(text: str):
    text_lower = text.lower()
    for keyword, img_src in DIAGRAM_MAP.items():
        if keyword in text_lower:
            try:
                st.image(img_src, caption=keyword.title(), use_container_width=True)
            except Exception:
                st.caption(f"[Diagram: {keyword.title()} — image unavailable]")
```

---

### 5. User Preferences

#### Data Model

```python
DEFAULT_PREFERENCES = {
    "theme": "dark",
    "font_size": "medium",
    "response_style": "detailed",
    "show_videos": True,
}
```

Added to `users.json` per user under the key `"preferences"`.

#### Migration

`login_user()` is extended to check for and add missing `preferences` and `progress` fields:

```python
def login_user(username, password):
    users = load_users()
    # ... existing auth checks ...
    migrated = False
    for field, default in [
        ("history",     []),
        ("bookmarks",   []),
        ("preferences", dict(DEFAULT_PREFERENCES)),
        ("progress",    dict(DEFAULT_PROGRESS)),
    ]:
        if field not in users[username]:
            users[username][field] = default
            migrated = True
    if migrated:
        save_users(users)
    return True, "Welcome back!"
```

`register_user()` is similarly extended to include `preferences` and `progress` in the initial record.

#### CSS Injection

```python
FONT_SIZE_MAP = {"small": "0.85rem", "medium": "0.95rem", "large": "1.1rem"}

def apply_theme(prefs: dict):
    font_size = FONT_SIZE_MAP.get(prefs.get("font_size", "medium"), "0.95rem")
    light_override = ""
    if prefs.get("theme") == "light":
        light_override = """
        :root {
            --bg:#ffffff; --bg2:#f5f5f5; --bg3:#eeeeee; --card:#fafafa;
            --border:#e0e0e0; --bh:#cccccc;
            --t1:#1a1a1a; --t2:#555555; --tm:#888888;
            --ub:#d0e4ff;
        }
        .stApp { background: #ffffff !important; color: #1a1a1a !important; }
        """
    st.markdown(f"""
    <style>
    {light_override}
    .stChatMessage[data-testid="stChatMessageAssistant"] .stMarkdown {{
        font-size: {font_size} !important;
    }}
    .stChatMessage[data-testid="stChatMessageUser"] .stMarkdown {{
        font-size: {font_size} !important;
    }}
    </style>
    """, unsafe_allow_html=True)
```

#### System Prompt Modifier

```python
def build_system_prompt(kb: str, response_style: str) -> str:
    base = f"""You are PhysicsAI, a professional and friendly Physics assistant for 12th Grade students.
Syllabus context:\n{kb}\n
Guidelines:
- Be clear, concise, and encouraging.
- Use LaTeX for math: $E=mc^2$
- Format with headings and bullets where helpful.
- For unrelated topics, redirect politely to physics."""
    if response_style == "concise":
        base += "\n- Keep your response under 150 words."
    return base
```

---

### 6. Learning Progress Tracking

#### Data Model

```python
DEFAULT_PROGRESS = {
    "topics_studied": [],
    "quiz_scores": [],
}
```

#### Topic Detection

```python
TOPIC_NAMES = [label for _, label, _ in TOPICS]  # from the existing TOPICS list

def detect_topic(text: str) -> str | None:
    text_lower = text.lower()
    for name in TOPIC_NAMES:
        if name.lower() in text_lower:
            return name
    return None

def record_topic(username: str, topic: str):
    users = load_users()
    progress = users[username].setdefault("progress", dict(DEFAULT_PROGRESS))
    if topic not in progress["topics_studied"]:
        progress["topics_studied"].append(topic)
        users[username]["progress"] = progress
        save_users(users)
```

#### Quiz Score Recording

```python
def record_quiz_score(username: str, topic: str, score: int, total: int):
    users = load_users()
    progress = users[username].setdefault("progress", dict(DEFAULT_PROGRESS))
    progress["quiz_scores"].append({
        "topic": topic,
        "score": score,
        "total": total,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    })
    users[username]["progress"] = progress
    save_users(users)
```

The quiz block in the existing UI is extended to call `record_quiz_score()` when all questions have been answered.

---

### 7. Recommendation Engine

```python
def get_recommendations(topics_studied: list[str], limit: int = 3) -> list[str]:
    all_topics = [label for _, label, _ in TOPICS]
    unstudied = [t for t in all_topics if t not in topics_studied]
    return unstudied[:limit]
```

Rendered in the sidebar:

```python
# Inside the sidebar block, after Quick Topics
recommendations = get_recommendations(progress.get("topics_studied", []))
if topics_studied:
    st.markdown('<div class="sb-label">Suggested for You</div>', unsafe_allow_html=True)
    if recommendations:
        for rec in recommendations:
            # find the default query for this topic
            query = next((q for _, l, q in TOPICS if l == rec), f"Explain {rec}")
            if st.button(f"💡  {rec}", key=f"rec_{rec}"):
                # send query and record topic
                ...
    else:
        st.markdown("✅ All topics covered!", unsafe_allow_html=True)
```

---

### 8. Bookmark Notes

#### Data Model Extension

Each bookmark object gains a `"note"` field (default `""`):

```python
def add_bookmark(role, content):
    # ... existing duplicate check ...
    bookmarks.insert(0, {
        "id": str(uuid.uuid4()),
        "role": role,
        "content": content,
        "bookmarked_at": datetime.now().isoformat(),
        "note": "",          # ← new field
    })
```

#### Note Persistence

```python
def save_bookmark_note(username: str, bookmark_id: str, note: str):
    users = load_users()
    for b in users[username].get("bookmarks", []):
        if b["id"] == bookmark_id:
            b["note"] = note
            break
    save_users(users)
```

#### Sidebar Rendering

```python
for i, b in enumerate(bookmarks[:5]):
    b_text = b["content"][:20].replace('\n', ' ')
    with st.expander(f"🔖 {b_text}..."):
        st.markdown(b["content"])
        current_note = b.get("note", "")
        new_note = st.text_area("Study Note", value=current_note, key=f"note_{b['id']}")
        if st.button("💾 Save Note", key=f"save_note_{b['id']}"):
            save_bookmark_note(uname, b["id"], new_note)
            st.toast("Note saved!")
```

---

## Data Models

### `users.json` — Extended User Record

```json
{
  "username": {
    "password": "<sha256>",
    "history": [ ... ],
    "bookmarks": [
      {
        "id": "<uuid>",
        "role": "assistant",
        "content": "...",
        "bookmarked_at": "2024-01-01T00:00:00",
        "note": "My personal annotation"
      }
    ],
    "preferences": {
      "theme": "dark",
      "font_size": "medium",
      "response_style": "detailed",
      "show_videos": true
    },
    "progress": {
      "topics_studied": ["Electrostatics", "Magnetism"],
      "quiz_scores": [
        {
          "topic": "Electrostatics",
          "score": 2,
          "total": 3,
          "timestamp": "2024-01-01T12:00:00Z"
        }
      ]
    }
  }
}
```

---

## Error Handling

| Scenario | Handling |
|---|---|
| YouTube API key missing | `fetch_youtube_video` returns `None`; no embed shown |
| YouTube API network error / quota | Exception caught silently; no embed shown |
| YouTube API returns empty results | `None` returned; no embed shown |
| Diagram image URL unreachable | `st.caption()` with alt-text shown |
| `users.json` missing on first run | `load_users()` returns `{}`; file created on first save |
| Malformed `users.json` | `json.JSONDecodeError` caught; app shows error and stops |
| Quiz JSON parse failure | Existing `try/except` retained; error shown to user |
| Missing `preferences`/`progress` fields | Migration in `login_user()` adds defaults transparently |

---

## Preferences Sidebar Panel

```python
with st.expander("⚙️ Preferences"):
    prefs = users[uname].get("preferences", dict(DEFAULT_PREFERENCES))
    new_theme = st.selectbox("Theme", ["dark", "light"],
                             index=0 if prefs["theme"] == "dark" else 1,
                             key="pref_theme")
    new_font  = st.selectbox("Font Size", ["small", "medium", "large"],
                             index=["small","medium","large"].index(prefs["font_size"]),
                             key="pref_font")
    new_style = st.selectbox("Response Style", ["detailed", "concise"],
                             index=0 if prefs["response_style"] == "detailed" else 1,
                             key="pref_style")
    new_videos = st.toggle("Show Video Suggestions", value=prefs.get("show_videos", True),
                           key="pref_videos")
    if st.button("Save Preferences", key="save_prefs"):
        updated = {"theme": new_theme, "font_size": new_font,
                   "response_style": new_style, "show_videos": new_videos}
        users = load_users()
        users[uname]["preferences"] = updated
        save_users(users)
        st.session_state["preferences"] = updated
        st.toast("Preferences saved!")
        st.rerun()
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Segment Parser Round-Trip

*For any* AI response string, parsing it into segments and then concatenating all segment contents (with their original delimiters restored) SHALL produce a string equal to the original input.

**Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.3**

---

### Property 2: Display Math Segments Are Correctly Identified

*For any* string containing one or more `$$...$$` blocks, the parser SHALL produce at least one segment of kind `"display_math"` for each such block, and the content of each such segment SHALL equal the text between the `$$` delimiters.

**Validates: Requirements 1.1**

---

### Property 3: Code Block Language Extraction

*For any* fenced code block ` ```lang\n...\n``` `, the parser SHALL produce a segment of kind `"code"` whose `language` field equals `lang`. *For any* fenced code block with no language tag, the `language` field SHALL equal `"text"`.

**Validates: Requirements 2.1, 2.2**

---

### Property 4: New User Preferences Defaults

*For any* new username registered through `register_user()`, the resulting record in `users.json` SHALL contain a `preferences` object with `theme = "dark"`, `font_size = "medium"`, `response_style = "detailed"`, and `show_videos = True`.

**Validates: Requirements 5.1, 5.2**

---

### Property 5: Preferences Migration Completeness

*For any* existing user record that is missing the `preferences` field, after `login_user()` is called, the record SHALL contain a `preferences` object with the default values, and the updated record SHALL be persisted to `users.json`.

**Validates: Requirements 5.3**

---

### Property 6: Preferences Persistence Round-Trip

*For any* valid preferences object (with valid values for `theme`, `font_size`, `response_style`, and `show_videos`), saving it via `save_users()` and then reloading via `load_users()` SHALL return an object equal to the original.

**Validates: Requirements 5.5**

---

### Property 7: Font Size CSS Mapping

*For any* value in `{"small", "medium", "large"}`, the `apply_theme()` function SHALL inject a CSS rule containing the corresponding rem value (`0.85rem`, `0.95rem`, or `1.1rem` respectively) into the page.

**Validates: Requirements 5.7**

---

### Property 8: Concise Style Prompt Injection

*For any* call to `build_system_prompt()` with `response_style = "concise"`, the returned string SHALL contain the substring `"150 words"`. *For any* call with `response_style = "detailed"`, the returned string SHALL NOT contain that substring.

**Validates: Requirements 5.8**

---

### Property 9: New User Progress Defaults

*For any* new username registered through `register_user()`, the resulting record SHALL contain a `progress` object with `topics_studied = []` and `quiz_scores = []`.

**Validates: Requirements 6.1, 6.2**

---

### Property 10: Progress Migration Completeness

*For any* existing user record missing the `progress` field, after `login_user()` is called, the record SHALL contain a `progress` object with `topics_studied = []` and `quiz_scores = []`, persisted to `users.json`.

**Validates: Requirements 6.3**

---

### Property 11: Topics Studied Idempotence

*For any* username and any topic name, calling `record_topic()` multiple times with the same topic SHALL result in the topic appearing exactly once in `topics_studied`.

**Validates: Requirements 6.4**

---

### Property 12: Quiz Score Append

*For any* username, topic, score, and total, after calling `record_quiz_score()`, the `quiz_scores` array SHALL contain an entry with matching `topic`, `score`, `total`, and a non-empty `timestamp`.

**Validates: Requirements 6.5**

---

### Property 13: Recommendation Set Correctness

*For any* `topics_studied` list that is a subset of the full TOPICS list, `get_recommendations()` SHALL return only topics that are NOT in `topics_studied`, and SHALL return at most 3 topics.

**Validates: Requirements 7.1, 7.2**

---

### Property 14: New Bookmark Note Initialization

*For any* bookmarked message content, the bookmark object created by `add_bookmark()` SHALL contain a `"note"` field equal to `""`.

**Validates: Requirements 8.1, 8.2**

---

### Property 15: Bookmark Note Persistence Round-Trip

*For any* bookmark ID and any note string, calling `save_bookmark_note()` and then reloading the user record via `load_users()` SHALL return the same note string for that bookmark.

**Validates: Requirements 8.5**

---

### Property 16: YouTube Cache Idempotence

*For any* search query string, calling `fetch_youtube_video()` twice within the same session SHALL invoke the YouTube API at most once (the second call is served from `@st.cache_data` cache).

**Validates: Requirements 3.5**
