# Implementation Plan: Rich Media & Personalization

## Overview

Extend the existing `stdbot.py` single-file Streamlit app with rich media rendering (LaTeX, syntax-highlighted code, YouTube embeds, inline diagrams) and personalization features (user preferences, learning progress tracking, topic recommendations, and bookmark study notes). All changes are confined to `stdbot.py` and `users.json`.

---

## Tasks

- [ ] 1. Extend user data model and migration logic
  - [ ] 1.1 Add `DEFAULT_PREFERENCES` and `DEFAULT_PROGRESS` constants
    - Define `DEFAULT_PREFERENCES = {"theme": "dark", "font_size": "medium", "response_style": "detailed", "show_videos": True}`
    - Define `DEFAULT_PROGRESS = {"topics_studied": [], "quiz_scores": []}`
    - Place these constants near the top of `stdbot.py` after existing constants
    - _Requirements: 5.1, 5.2, 6.1, 6.2_

  - [ ] 1.2 Update `register_user()` to include preferences and progress
    - Add `"preferences": dict(DEFAULT_PREFERENCES)` and `"progress": dict(DEFAULT_PROGRESS)` to the new user record
    - _Requirements: 5.2, 6.2_

  - [ ]* 1.3 Write property tests for new user defaults
    - **Property 4: New User Preferences Defaults** — registered user record contains correct default preferences
    - **Property 9: New User Progress Defaults** — registered user record contains `topics_studied = []` and `quiz_scores = []`
    - **Validates: Requirements 5.1, 5.2, 6.1, 6.2**

  - [ ] 1.4 Update `login_user()` migration to cover preferences and progress
    - Extend the migration loop to also add missing `"preferences"` and `"progress"` fields with their defaults
    - _Requirements: 5.3, 6.3_

  - [ ]* 1.5 Write property tests for migration completeness
    - **Property 5: Preferences Migration Completeness** — existing user missing `preferences` gets defaults after login
    - **Property 10: Progress Migration Completeness** — existing user missing `progress` gets defaults after login
    - **Validates: Requirements 5.3, 6.3**

  - [ ] 1.6 Add `save_preferences()` helper function
    - Write `save_preferences(username, prefs)` that updates `users[username]["preferences"]` and calls `save_users()`
    - _Requirements: 5.5_

  - [ ]* 1.7 Write property test for preferences persistence round-trip
    - **Property 6: Preferences Persistence Round-Trip** — saving and reloading preferences returns the original object
    - **Validates: Requirements 5.5**

- [ ] 2. Implement segment parser and rich media renderers
  - [ ] 2.1 Implement `Segment` dataclass and `parse_segments()` function
    - Define `Segment` dataclass with fields `kind`, `content`, `language`
    - Implement `parse_segments(text)` using the single-pass regex from the design (priority: display math → fenced code → inline math)
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.3_

  - [ ]* 2.2 Write property test for segment parser round-trip
    - **Property 1: Segment Parser Round-Trip** — joining all segment contents with delimiters reconstructs the original string
    - **Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.3**

  - [ ]* 2.3 Write property tests for display math and code block extraction
    - **Property 2: Display Math Segments Are Correctly Identified** — `$$...$$` blocks produce `display_math` segments with correct content
    - **Property 3: Code Block Language Extraction** — fenced code blocks produce `code` segments with correct `language` field; no-tag blocks default to `"text"`
    - **Validates: Requirements 1.1, 2.1, 2.2**

  - [ ] 2.4 Implement `render_response()` function
    - Iterate over `parse_segments(text)` and dispatch: `text` → `st.markdown()`, `display_math`/`inline_math` → `st.latex()`, `code` → `st.code(language=...)`
    - Call `render_diagrams(text)` at the end
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4_

  - [ ] 2.5 Replace `st.markdown(msg["content"])` with `render_response()` in the chat history loop and live chat loop
    - Update both the history replay loop and the live response block to call `render_response()` for assistant messages
    - _Requirements: 1.5, 2.4_

- [ ] 3. Checkpoint — Ensure segment parsing and rendering work correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implement YouTube video suggestions
  - [ ] 4.1 Implement `extract_yt_query()` and `fetch_youtube_video()` functions
    - `extract_yt_query(text)` extracts the first sentence, strips punctuation, appends "physics" if absent, truncates to 100 chars
    - `fetch_youtube_video(query)` calls YouTube Data API v3 `search.list` with `type=video`, `maxResults=1`; returns video ID or `None`; decorated with `@st.cache_data`
    - Read API key from `st.secrets.get("YOUTUBE_API_KEY", "")`; return `None` if key is absent
    - _Requirements: 3.1, 3.3, 3.4, 3.5_

  - [ ] 4.2 Implement `render_youtube()` function and integrate into `render_response()`
    - `render_youtube(text, show_videos)` calls `fetch_youtube_video()` and renders an `<iframe>` embed via `st.components.v1.html()` when a video ID is returned
    - Skip rendering when `show_videos=False` or when no video ID is returned
    - Call `render_youtube()` from `render_response()`, passing the user's `show_videos` preference
    - _Requirements: 3.2, 3.3, 3.4, 3.6_

- [ ] 5. Implement inline physics diagram renderer
  - [ ] 5.1 Define `DIAGRAM_MAP` constant and implement `render_diagrams()` function
    - Define `DIAGRAM_MAP` with at least four entries: `"circuit diagram"`, `"ray diagram"`, `"wave diagram"`, `"energy band diagram"` mapped to image URLs
    - `render_diagrams(text)` scans `text.lower()` for each keyword and calls `st.image()` for matches; falls back to `st.caption()` on load failure
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 6. Implement user preferences panel and CSS theming
  - [ ] 6.1 Implement `apply_theme()` and `build_system_prompt()` functions
    - `apply_theme(prefs)` injects CSS overrides for font size and optional light-mode variables using `st.markdown()`
    - `build_system_prompt(kb, response_style)` appends the 150-word constraint when `response_style == "concise"`
    - _Requirements: 5.6, 5.7, 5.8_

  - [ ]* 6.2 Write property tests for theme and prompt functions
    - **Property 7: Font Size CSS Mapping** — `apply_theme()` injects the correct rem value for each font size option
    - **Property 8: Concise Style Prompt Injection** — `build_system_prompt()` includes "150 words" for concise, excludes it for detailed
    - **Validates: Requirements 5.7, 5.8**

  - [ ] 6.3 Add preferences sidebar panel and wire `apply_theme()` and `build_system_prompt()` into the app
    - Add `st.expander("⚙️ Preferences")` in the sidebar with selectboxes for `theme`, `font_size`, `response_style` and a toggle for `show_videos`
    - On "Save Preferences" button click: persist via `save_preferences()`, update `st.session_state["preferences"]`, show `st.toast()`, and call `st.rerun()`
    - Call `apply_theme(prefs)` at the top of the main app section (after login check)
    - Pass `response_style` to `build_system_prompt()` inside `init_chat()` (or re-initialize chat when style changes)
    - _Requirements: 5.4, 5.5, 5.6, 5.7, 5.8_

- [ ] 7. Implement learning progress tracking
  - [ ] 7.1 Implement `detect_topic()` and `record_topic()` functions
    - `detect_topic(text)` matches text against `TOPIC_NAMES` (derived from the existing `TOPICS` list) and returns the first match or `None`
    - `record_topic(username, topic)` appends the topic to `topics_studied` only if not already present, then saves
    - _Requirements: 6.4_

  - [ ]* 7.2 Write property test for topics studied idempotence
    - **Property 11: Topics Studied Idempotence** — calling `record_topic()` multiple times with the same topic results in exactly one entry
    - **Validates: Requirements 6.4**

  - [ ] 7.3 Implement `record_quiz_score()` function
    - Appends `{"topic": ..., "score": ..., "total": ..., "timestamp": ...}` to `quiz_scores` and saves
    - _Requirements: 6.5_

  - [ ]* 7.4 Write property test for quiz score append
    - **Property 12: Quiz Score Append** — after `record_quiz_score()`, the entry with matching topic/score/total and non-empty timestamp is present
    - **Validates: Requirements 6.5**

  - [ ] 7.5 Wire `record_topic()` into the chat input handler and Quick Topic buttons
    - After each AI response, call `detect_topic()` on the user message and AI response; if a topic is found, call `record_topic()`
    - Also call `record_topic()` when a Quick Topic button is clicked
    - _Requirements: 6.4_

  - [ ] 7.6 Wire `record_quiz_score()` into the quiz block and add progress summary to sidebar
    - After all quiz questions are answered, compute `score` and call `record_quiz_score()`
    - Add a progress summary in the sidebar showing count of unique topics studied and most recent quiz score
    - _Requirements: 6.5, 6.6_

- [ ] 8. Checkpoint — Ensure progress tracking and preferences work end-to-end
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implement personalized topic recommendations
  - [ ] 9.1 Implement `get_recommendations()` function
    - `get_recommendations(topics_studied, limit=3)` returns up to `limit` topics from `TOPICS` not in `topics_studied`
    - _Requirements: 7.1, 7.2_

  - [ ]* 9.2 Write property test for recommendation set correctness
    - **Property 13: Recommendation Set Correctness** — returned topics are not in `topics_studied` and count ≤ 3
    - **Validates: Requirements 7.1, 7.2**

  - [ ] 9.3 Add "Suggested for You" section to the sidebar
    - Show up to 3 recommended topic buttons when `len(topics_studied) > 0`
    - Show "✅ All topics covered!" when all topics are studied
    - Hide the section entirely when `topics_studied` is empty
    - On button click: send the topic's default query to the AI and call `record_topic()`
    - _Requirements: 7.2, 7.3, 7.4, 7.5_

- [ ] 10. Implement custom study notes on bookmarks
  - [ ] 10.1 Update `add_bookmark()` to include the `note` field
    - Add `"note": ""` to every new bookmark object created in `add_bookmark()`
    - _Requirements: 8.1, 8.2_

  - [ ]* 10.2 Write property test for new bookmark note initialization
    - **Property 14: New Bookmark Note Initialization** — every bookmark created by `add_bookmark()` has `note == ""`
    - **Validates: Requirements 8.1, 8.2**

  - [ ] 10.3 Implement `save_bookmark_note()` function
    - `save_bookmark_note(username, bookmark_id, note)` finds the bookmark by ID, updates its `note` field, and saves
    - _Requirements: 8.5_

  - [ ]* 10.4 Write property test for bookmark note persistence round-trip
    - **Property 15: Bookmark Note Persistence Round-Trip** — saving a note and reloading returns the same string
    - **Validates: Requirements 8.5_

  - [ ] 10.5 Update bookmark sidebar rendering to include note text area and save button
    - Inside each bookmark `st.expander`, add a `st.text_area("Study Note", ...)` pre-populated with `b.get("note", "")`
    - Add a "💾 Save Note" button that calls `save_bookmark_note()` and shows `st.toast("Note saved!")`
    - _Requirements: 8.3, 8.4, 8.5, 8.6_

- [ ] 11. Final checkpoint — Ensure all features are integrated and tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- All changes are confined to `stdbot.py` and `users.json` — no new files required
- The YouTube API key must be added to Streamlit secrets (`YOUTUBE_API_KEY`) for video embeds to work; the feature degrades gracefully without it
- Property tests should use `hypothesis` or `pytest` with manually constructed fixtures; run with `pytest` from the project root
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical milestones

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.4", "2.1", "5.1"] },
    { "id": 2, "tasks": ["1.3", "1.5", "1.6", "2.2", "2.3", "2.4"] },
    { "id": 3, "tasks": ["1.7", "2.5", "4.1", "6.1", "7.1", "7.3", "9.1", "10.1", "10.3"] },
    { "id": 4, "tasks": ["4.2", "6.2", "6.3", "7.2", "7.4", "9.2", "10.2", "10.4"] },
    { "id": 5, "tasks": ["7.5", "9.3", "10.5"] },
    { "id": 6, "tasks": ["7.6"] }
  ]
}
```
