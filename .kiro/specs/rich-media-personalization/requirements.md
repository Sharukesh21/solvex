# Requirements Document

## Introduction

This document specifies the requirements for adding rich media rendering and personalization capabilities to the PhysicsAI chatbot (stdbot.py). The existing app is a single-file Streamlit application that uses the Gemini 2.5 Flash model to tutor 12th-grade physics students. It stores per-user data (history, bookmarks) in a local `users.json` file.

The feature set covers four areas:
1. **Rich Media** — LaTeX math rendering, syntax-highlighted code blocks, inline physics diagrams/images, and auto-fetched YouTube video suggestions embedded in responses.
2. **Personalization** — User-configurable preferences (theme, font size, response style), per-user learning progress tracking (topics studied, quiz scores), personalized topic recommendations, and custom study notes on bookmarks.

---

## Glossary

- **App**: The PhysicsAI Streamlit application (`stdbot.py`).
- **User**: An authenticated student who has logged in to the App.
- **AI Response**: The text returned by the Gemini 2.5 Flash model for a given user message.
- **Math Block**: A segment of an AI Response delimited by `$$...$$` (display) or `$...$` (inline) LaTeX markers.
- **Code Block**: A segment of an AI Response delimited by triple backticks (` ``` `), optionally with a language tag.
- **LaTeX Renderer**: The component that parses Math Blocks from an AI Response and renders them using `st.latex()`.
- **Code Renderer**: The component that parses Code Blocks from an AI Response and renders them using `st.code()` with syntax highlighting.
- **YouTube Fetcher**: The component that calls the YouTube Data API v3 to retrieve a video matching a search query.
- **Video Embed**: An inline `<iframe>` rendered via `st.components.v1.html()` that plays a YouTube video.
- **Preferences**: A per-user JSON object stored in `users.json` containing theme, font size, and response style settings.
- **Progress Record**: A per-user JSON object stored in `users.json` containing a list of studied topics and a list of quiz score entries.
- **Recommendation Engine**: The component that analyses a User's chat history to suggest relevant physics topics.
- **Study Note**: A free-text annotation a User can attach to a bookmarked message.
- **users.json**: The local JSON file used by the App to persist all user data.

---

## Requirements

### Requirement 1 — LaTeX Math Rendering

**User Story:** As a student, I want mathematical equations in AI responses to be rendered as formatted LaTeX, so that I can read physics formulas clearly instead of seeing raw markup.

#### Acceptance Criteria

1. WHEN an AI Response is displayed, THE LaTeX Renderer SHALL parse all `$$...$$` display-math segments and render each one using `st.latex()` in place of the raw delimited text.
2. WHEN an AI Response is displayed, THE LaTeX Renderer SHALL parse all `$...$` inline-math segments and render each one using `st.latex()` in place of the raw delimited text.
3. WHEN an AI Response contains both plain text and Math Blocks, THE LaTeX Renderer SHALL preserve the original reading order by rendering plain-text segments with `st.markdown()` and Math Blocks with `st.latex()` interleaved in sequence.
4. IF an AI Response contains no Math Blocks, THEN THE LaTeX Renderer SHALL render the entire response as plain markdown without invoking `st.latex()`.
5. THE App SHALL apply LaTeX rendering to every AI Response displayed in the chat history, including messages loaded from saved chat sessions.

---

### Requirement 2 — Syntax-Highlighted Code Blocks

**User Story:** As a student, I want code and formula derivations in AI responses to appear with syntax highlighting, so that I can distinguish code structure at a glance.

#### Acceptance Criteria

1. WHEN an AI Response is displayed, THE Code Renderer SHALL detect all triple-backtick Code Blocks and render each one using `st.code()` with the language tag extracted from the opening fence (e.g., `python`, `latex`, `text`).
2. IF a Code Block has no language tag, THEN THE Code Renderer SHALL render it using `st.code()` with `language="text"`.
3. WHEN an AI Response contains both Code Blocks and Math Blocks, THE App SHALL render Code Blocks via the Code Renderer and Math Blocks via the LaTeX Renderer, maintaining the original segment order.
4. THE App SHALL apply Code Block rendering to every AI Response displayed in the chat history, including messages loaded from saved chat sessions.

---

### Requirement 3 — YouTube Video Suggestions

**User Story:** As a student, I want relevant YouTube videos to be automatically suggested and embedded after AI responses, so that I can watch visual explanations without leaving the app.

#### Acceptance Criteria

1. WHEN the App receives an AI Response, THE YouTube Fetcher SHALL extract a physics-relevant search query from the response text and call the YouTube Data API v3 `search.list` endpoint with `type=video`, `maxResults=1`, and the extracted query.
2. WHEN the YouTube Data API returns a result, THE App SHALL render a Video Embed for the top result directly below the AI Response using `st.components.v1.html()`.
3. IF the YouTube Data API returns no results for the extracted query, THEN THE App SHALL display no video embed and SHALL NOT display an error message to the User.
4. IF the YouTube Data API call fails due to a network error or quota exhaustion, THEN THE App SHALL silently suppress the error and continue displaying the AI Response without a video embed.
5. THE App SHALL cache the YouTube API result for each unique search query within a session to avoid redundant API calls for repeated queries.
6. WHERE a User has disabled video suggestions in Preferences, THE App SHALL skip the YouTube Fetcher and SHALL NOT render any Video Embed.

---

### Requirement 4 — Inline Physics Diagrams and Images

**User Story:** As a student, I want relevant physics diagrams to appear inline with AI responses, so that I can visualise concepts without searching externally.

#### Acceptance Criteria

1. WHEN an AI Response references a well-known physics diagram (identified by a predefined keyword list such as "circuit diagram", "ray diagram", "wave diagram", "energy band diagram"), THE App SHALL render a corresponding static image asset using `st.image()` below the relevant response segment.
2. THE App SHALL maintain a local mapping of diagram keywords to image file paths or URLs, and SHALL only render images for keywords present in that mapping.
3. IF no diagram keyword from the mapping is found in an AI Response, THEN THE App SHALL render no image for that response.
4. WHERE an image asset is unavailable or fails to load, THE App SHALL display a descriptive alt-text label in place of the image using `st.caption()`.

---

### Requirement 5 — User Preferences

**User Story:** As a student, I want to configure my theme, font size, and response style, so that the app matches my reading comfort and learning pace.

#### Acceptance Criteria

1. THE App SHALL store a `preferences` object in `users.json` for each User, containing at minimum the fields: `theme` (`"dark"` or `"light"`), `font_size` (`"small"`, `"medium"`, or `"large"`), and `response_style` (`"concise"` or `"detailed"`).
2. WHEN a new User account is created, THE App SHALL initialise the `preferences` object with default values: `theme = "dark"`, `font_size = "medium"`, `response_style = "detailed"`.
3. WHEN an existing User logs in and the `preferences` field is absent from their record, THE App SHALL migrate the record by adding the `preferences` object with the default values defined in criterion 2 and saving the updated record to `users.json`.
4. THE App SHALL expose a preferences panel in the sidebar that allows the User to change `theme`, `font_size`, and `response_style` using Streamlit select widgets.
5. WHEN the User saves updated preferences, THE App SHALL persist the new values to `users.json` and apply them to the current session immediately without requiring a full page reload.
6. WHILE `theme = "light"` is active, THE App SHALL inject a light-mode CSS override that replaces the dark-theme CSS variables with light equivalents.
7. WHILE `font_size = "small"` is active, THE App SHALL apply a CSS font-size of `0.85rem` to chat message text. WHILE `font_size = "medium"` is active, THE App SHALL apply `0.95rem`. WHILE `font_size = "large"` is active, THE App SHALL apply `1.1rem`.
8. WHEN `response_style = "concise"` is set, THE App SHALL append an instruction to the Gemini system prompt directing the model to keep responses under 150 words. WHEN `response_style = "detailed"` is set, THE App SHALL use the default system prompt without a word-count constraint.

---

### Requirement 6 — Learning Progress Tracking

**User Story:** As a student, I want the app to track which topics I have studied and record my quiz scores, so that I can monitor my learning progress over time.

#### Acceptance Criteria

1. THE App SHALL store a `progress` object in `users.json` for each User, containing: `topics_studied` (an array of topic name strings) and `quiz_scores` (an array of objects with fields `topic`, `score`, `total`, and `timestamp`).
2. WHEN a new User account is created, THE App SHALL initialise the `progress` object with `topics_studied = []` and `quiz_scores = []`.
3. WHEN an existing User logs in and the `progress` field is absent from their record, THE App SHALL migrate the record by adding the `progress` object with the default values defined in criterion 2 and saving the updated record to `users.json`.
4. WHEN the User sends a message or clicks a Quick Topic shortcut, THE App SHALL identify the physics topic of the conversation (using the chat title or a keyword match against the TOPICS list) and append the topic name to `topics_studied` if it is not already present.
5. WHEN the User completes a quiz (answers all questions in a quiz block), THE App SHALL append an entry to `quiz_scores` containing the topic name, the number of correct answers as `score`, the total number of questions as `total`, and the current UTC timestamp as `timestamp`.
6. THE App SHALL display a progress summary in the sidebar showing the count of unique topics studied and the most recent quiz score.

---

### Requirement 7 — Personalized Topic Recommendations

**User Story:** As a student, I want the app to suggest physics topics I haven't studied yet, so that I can discover gaps in my learning.

#### Acceptance Criteria

1. THE Recommendation Engine SHALL compare the User's `topics_studied` list against the full TOPICS list defined in the App and identify topics not yet present in `topics_studied`.
2. WHEN the User opens the App and has at least one studied topic, THE App SHALL display up to three recommended topics in the sidebar under a "Suggested for You" section.
3. IF the User has studied all topics in the TOPICS list, THEN THE App SHALL display a "All topics covered!" message in the "Suggested for You" section instead of topic buttons.
4. IF the User has no studied topics, THEN THE App SHALL NOT display the "Suggested for You" section.
5. WHEN the User clicks a recommended topic button, THE App SHALL send the corresponding default query for that topic to the AI and record the topic in `topics_studied` as defined in Requirement 6, criterion 4.

---

### Requirement 8 — Custom Study Notes on Bookmarks

**User Story:** As a student, I want to attach personal study notes to my bookmarks, so that I can annotate important AI responses with my own thoughts.

#### Acceptance Criteria

1. THE App SHALL store a `note` field (string, default empty string `""`) on each bookmark object in the `bookmarks` array within `users.json`.
2. WHEN a new bookmark is created, THE App SHALL initialise the `note` field to `""`.
3. WHEN an existing bookmark record does not contain a `note` field, THE App SHALL treat the note as `""` without modifying the stored record until the User explicitly saves a note.
4. THE App SHALL render a text area input within each bookmark's sidebar expander, pre-populated with the current value of the `note` field.
5. WHEN the User edits the text area and clicks a "Save Note" button within the bookmark expander, THE App SHALL persist the updated `note` value to `users.json` for that bookmark.
6. WHEN the User saves a note, THE App SHALL display a confirmation toast message using `st.toast()`.
