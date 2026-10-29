# Requirements Document

## Introduction

This document specifies the requirements for upgrading the existing PhysicsAI Flask application with a cyberpunk-themed dashboard interface. The enhancement will transform the current minimal UI (templates/index.html) into a modern, visually striking dashboard using pure CSS with glassmorphism effects, neon accents, and custom animations. The implementation will maintain full compatibility with the existing Flask backend structure while providing an immersive, futuristic user experience for 12th-grade physics students.

## Glossary

- **Dashboard_System**: The enhanced Flask template-based user interface that displays student statistics, chat interface, and learning tools
- **Glassmorphism_Engine**: Pure CSS implementation creating frosted glass visual effects with backdrop blur and transparency
- **Animation_Controller**: CSS-based animation system managing transitions, hover effects, and dynamic visual feedback
- **Theme_Manager**: CSS custom properties (variables) system controlling color schemes, neon accents, and visual consistency
- **Flask_Backend**: Existing Python Flask application providing routing, session management, and API endpoints
- **Template_Renderer**: Flask's Jinja2 template engine rendering HTML with dynamic data
- **Static_Assets**: CSS and JavaScript files served from the /static directory
- **User_Session**: Flask session object maintaining authenticated user state and preferences
- **Responsive_Layout**: CSS grid and flexbox implementation ensuring cross-device compatibility
- **Neon_Accent**: Bright, glowing color highlights (cyan, magenta, purple) characteristic of cyberpunk aesthetic
- **Sidebar_Navigation**: Left-side navigation panel containing user profile, quick topics, tools, and formula sheet
- **Chat_Container**: Main content area displaying conversation history and AI responses
- **Welcome_Screen**: Initial landing view with feature cards shown before first chat interaction
- **Input_Bar**: Fixed bottom textarea with send button for user message submission
- **Modal_Overlay**: Popup dialogs for quiz and bookmarks functionality
- **Toast_Notification**: Temporary notification messages appearing in top-right corner
- **Stat_Card**: Visual component displaying numerical metrics (questions asked, bookmarks saved)
- **Formula_Sheet**: Collapsible sidebar section displaying physics formulas by chapter
- **MathJax**: JavaScript library rendering LaTeX mathematical notation
- **Markdown_Renderer**: JavaScript function converting markdown syntax to HTML

## Requirements

### Requirement 1: Cyberpunk Visual Theme Implementation

**User Story:** As a student user, I want an immersive cyberpunk-themed interface with neon accents and glassmorphism effects, so that my learning experience feels modern and engaging.

#### Acceptance Criteria

1. THE Dashboard_System SHALL apply a dark background color scheme with values between #0d0d0d and #1e1e1e
2. THE Theme_Manager SHALL define CSS custom properties for at least three neon accent colors (cyan #7cb9f4, green #4caf7d, red #e05c5c)
3. THE Glassmorphism_Engine SHALL apply backdrop-filter blur effects with minimum 10px blur radius to card components
4. THE Glassmorphism_Engine SHALL set card background transparency between rgba(255,255,255,0.02) and rgba(255,255,255,0.05)
5. WHEN a user hovers over interactive elements, THE Animation_Controller SHALL apply smooth color transitions within 200ms
6. THE Dashboard_System SHALL use border colors with maximum 15% opacity for subtle separation between components
7. THE Theme_Manager SHALL maintain consistent border-radius values between 10px and 24px across all card components

### Requirement 2: Enhanced Template Structure

**User Story:** As a developer, I want to upgrade the existing templates/index.html file with advanced CSS classes and structure, so that the cyberpunk theme integrates seamlessly with the Flask application.

#### Acceptance Criteria

1. THE Template_Renderer SHALL preserve all existing Jinja2 template variables (username, stats, daily_tip, formula_sheet)
2. THE Dashboard_System SHALL maintain the existing HTML structure with app-container, sidebar, and main-content divisions
3. THE Template_Renderer SHALL include MathJax CDN script reference in the HTML head section
4. THE Dashboard_System SHALL link to static/style.css using Flask's url_for helper function
5. THE Dashboard_System SHALL link to static/app.js using Flask's url_for helper function
6. WHEN the template renders, THE Dashboard_System SHALL display user avatar with first letter of username in uppercase
7. THE Dashboard_System SHALL preserve all existing modal overlays (quiz-modal, bookmarks-modal) with updated styling

### Requirement 3: Glassmorphism Card Components

**User Story:** As a student user, I want UI cards with frosted glass effects, so that the interface has depth and visual hierarchy.

#### Acceptance Criteria

1. THE Glassmorphism_Engine SHALL apply backdrop-filter: blur(25px) to all elements with class "glass-card"
2. THE Glassmorphism_Engine SHALL set background: rgba(255,255,255,0.03) for glass-card elements
3. THE Glassmorphism_Engine SHALL apply 1px solid border with rgba(255,255,255,0.05) opacity to glass-card elements
4. THE Glassmorphism_Engine SHALL set border-radius: 24px for glass-card elements
5. THE Glassmorphism_Engine SHALL apply padding: 2rem to glass-card elements
6. WHEN multiple glass-card elements overlap, THE Glassmorphism_Engine SHALL maintain visual transparency hierarchy
7. THE Glassmorphism_Engine SHALL apply box-shadow with rgba(0,0,0,0.4) to glass-card elements for depth perception

### Requirement 4: Neon Accent System

**User Story:** As a student user, I want glowing neon highlights on interactive elements, so that the interface feels futuristic and responsive.

#### Acceptance Criteria

1. THE Theme_Manager SHALL define --acc CSS variable with value #7cb9f4 for primary accent color
2. THE Theme_Manager SHALL define --acc-s CSS variable with value rgba(124,185,244,0.12) for subtle accent backgrounds
3. THE Theme_Manager SHALL define --acc-h CSS variable with value rgba(124,185,244,0.18) for hover state backgrounds
4. WHEN a user hovers over buttons with class "btn-new-chat", THE Animation_Controller SHALL apply --acc-h background color
5. WHEN a user focuses on the message input, THE Animation_Controller SHALL apply 3px box-shadow with rgba(124,185,244,0.1)
6. THE Dashboard_System SHALL apply --acc color to stat-num elements displaying numerical metrics
7. THE Animation_Controller SHALL apply glow effect with 0 0 20px rgba(124,185,244,0.4) to primary action buttons

### Requirement 5: Custom CSS Animations

**User Story:** As a student user, I want smooth animations and transitions throughout the interface, so that interactions feel polished and responsive.

#### Acceptance Criteria

1. THE Animation_Controller SHALL define @keyframes slideIn animation with translateX from -20px to 0px over 250ms
2. THE Animation_Controller SHALL define @keyframes fadeIn animation with opacity from 0 to 1 over 600ms
3. THE Animation_Controller SHALL define @keyframes typingBounce animation for typing indicator dots with 1.2s duration
4. WHEN a toast notification appears, THE Animation_Controller SHALL apply slideIn animation
5. WHEN a formula-card element renders, THE Animation_Controller SHALL apply fadeIn animation
6. WHEN a user hovers over formula-card elements, THE Animation_Controller SHALL apply translateY(-8px) transform within 300ms
7. THE Animation_Controller SHALL apply transition: all 0.2s to all interactive button elements

### Requirement 6: Responsive Sidebar Navigation

**User Story:** As a student user, I want a fixed sidebar with my profile, stats, and quick access tools, so that I can navigate efficiently without scrolling.

#### Acceptance Criteria

1. THE Sidebar_Navigation SHALL maintain fixed width of 268px on desktop viewports
2. THE Sidebar_Navigation SHALL apply background color --bg2 (#141414) with 1px solid border on right edge
3. THE Sidebar_Navigation SHALL display user-badge component with user avatar and username at the top
4. THE Sidebar_Navigation SHALL display stats-row component showing total questions and bookmarks count
5. THE Sidebar_Navigation SHALL render btn-new-chat button with --acc-s background and --acc border color
6. THE Sidebar_Navigation SHALL display sidebar-section elements for Quick Topics, Tools, and Formula Sheet
7. WHEN a user clicks sidebar-btn elements, THE Flask_Backend SHALL handle navigation or trigger JavaScript functions

### Requirement 7: Chat Interface Enhancement

**User Story:** As a student user, I want a visually distinct chat interface with clear message bubbles and role differentiation, so that conversations are easy to follow.

#### Acceptance Criteria

1. THE Chat_Container SHALL display messages in a scrollable area with max-width: 780px centered layout
2. THE Chat_Container SHALL render user messages with msg-row user class aligned to the right
3. THE Chat_Container SHALL render assistant messages with msg-row assistant class aligned to the left
4. THE Chat_Container SHALL display user avatar with gradient background linear-gradient(135deg, var(--acc), #34a853)
5. THE Chat_Container SHALL display assistant avatar with ⚛️ emoji on gradient background
6. THE Chat_Container SHALL apply --ub (#1e3a5f) background color to user message bubbles
7. THE Chat_Container SHALL apply --card (#181818) background color to assistant message bubbles

### Requirement 8: Welcome Screen with Feature Cards

**User Story:** As a student user, I want an attractive welcome screen with topic shortcuts when I first load the dashboard, so that I can quickly start learning.

#### Acceptance Criteria

1. THE Welcome_Screen SHALL display when no chat messages exist in the current session
2. THE Welcome_Screen SHALL render a welcome-logo element with 68px dimensions and gradient background
3. THE Welcome_Screen SHALL display greeting text "Hello, {username}! 👋" with font-size: 1.8rem
4. THE Welcome_Screen SHALL render feature-grid with 2-column grid layout
5. THE Welcome_Screen SHALL display four feature-card elements for Electrostatics, EM Induction, Wave Optics, and Semiconductors
6. WHEN a user clicks a feature-card, THE Dashboard_System SHALL call askQ JavaScript function with predefined question
7. WHEN the first message is sent, THE Dashboard_System SHALL hide Welcome_Screen and display Chat_Container

### Requirement 9: Input Bar with Enhanced Styling

**User Story:** As a student user, I want a fixed bottom input bar with smooth focus effects, so that I can easily type questions without distraction.

#### Acceptance Criteria

1. THE Input_Bar SHALL maintain fixed position at bottom of viewport with gradient background
2. THE Input_Bar SHALL contain input-wrap element with max-width: 780px centered layout
3. THE Input_Bar SHALL apply --bg3 (#1e1e1e) background color to input-wrap with 1px solid border
4. THE Input_Bar SHALL set border-radius: 16px for input-wrap element
5. WHEN the msg-input textarea receives focus, THE Animation_Controller SHALL apply --acc border color
6. WHEN the msg-input textarea receives focus, THE Animation_Controller SHALL apply 3px box-shadow with rgba(124,185,244,0.08)
7. THE Input_Bar SHALL display send-btn with --acc background color and 38px dimensions

### Requirement 10: Modal Dialog Styling

**User Story:** As a student user, I want visually consistent modal dialogs for quizzes and bookmarks, so that popup interactions match the cyberpunk theme.

#### Acceptance Criteria

1. THE Modal_Overlay SHALL apply fixed position covering entire viewport with rgba(0,0,0,0.7) background
2. THE Modal_Overlay SHALL apply backdrop-filter: blur(4px) for depth of field effect
3. THE Dashboard_System SHALL render modal elements with --bg3 background and 1px solid --border
4. THE Dashboard_System SHALL set modal width to 480px with max-width: 95vw for responsiveness
5. THE Dashboard_System SHALL apply border-radius: 16px to modal elements
6. THE Dashboard_System SHALL display modal-header with flex layout and modal-close button
7. THE Dashboard_System SHALL render modal-body with padding: 1.25rem and overflow-y: auto

### Requirement 11: Toast Notification System

**User Story:** As a student user, I want temporary notification messages with smooth animations, so that I receive feedback on my actions without disrupting my workflow.

#### Acceptance Criteria

1. THE Toast_Notification SHALL render in fixed position at top: 1.2rem and right: 1.2rem
2. THE Toast_Notification SHALL apply --bg3 background with 1px solid --border
3. THE Toast_Notification SHALL display appropriate icon (✅ for success, ❌ for error, ℹ️ for info)
4. WHEN a toast appears, THE Animation_Controller SHALL apply slideIn animation over 250ms
5. THE Toast_Notification SHALL automatically remove itself after 3000ms
6. THE Toast_Notification SHALL apply border-color: rgba(76,175,125,0.4) for success type
7. THE Toast_Notification SHALL apply border-color: rgba(224,92,92,0.4) for error type

### Requirement 12: Quiz Interface Styling

**User Story:** As a student user, I want an engaging quiz interface with clear visual feedback, so that testing my knowledge feels interactive and rewarding.

#### Acceptance Criteria

1. THE Dashboard_System SHALL display quiz-topic-select with 2-column grid layout for topic buttons
2. THE Dashboard_System SHALL render quiz-topic-btn elements with --bg4 background and 1px solid --border
3. WHEN a user hovers over quiz-topic-btn, THE Animation_Controller SHALL apply --acc-h background and --acc border color
4. THE Dashboard_System SHALL display quiz-question with font-size: 0.95rem and font-weight: 500
5. THE Dashboard_System SHALL render quiz-option buttons with --bg4 background in vertical flex layout
6. WHEN a user selects correct answer, THE Animation_Controller SHALL apply rgba(76,175,125,0.15) background with --green border
7. WHEN a user selects wrong answer, THE Animation_Controller SHALL apply rgba(224,92,92,0.15) background with --red border

### Requirement 13: Formula Sheet Component

**User Story:** As a student user, I want a collapsible formula sheet in the sidebar with hover effects, so that I can quickly reference equations while studying.

#### Acceptance Criteria

1. THE Formula_Sheet SHALL render as details/summary HTML elements for collapsible behavior
2. THE Formula_Sheet SHALL display formula-chapter summary elements with font-size: 0.78rem
3. THE Formula_Sheet SHALL render formula-item elements with --bg3 background and 1px solid --border
4. THE Formula_Sheet SHALL display formula-name with font-size: 0.72rem and --t2 color
5. THE Formula_Sheet SHALL display formula-expr with font-size: 0.8rem and monospace font-family
6. THE Formula_Sheet SHALL render formula-ask-btn with --acc color and transparent background
7. WHEN a user hovers over formula-chapter, THE Animation_Controller SHALL apply --bg3 background and --t1 color

### Requirement 14: Stat Card Display

**User Story:** As a student user, I want visual stat cards showing my activity metrics, so that I can track my learning progress at a glance.

#### Acceptance Criteria

1. THE Stat_Card SHALL render in stats-row container with flex layout and 8px gap
2. THE Stat_Card SHALL apply --bg3 background with 1px solid --border
3. THE Stat_Card SHALL set border-radius: 10px and padding: 0.6rem
4. THE Stat_Card SHALL display stat-num element with font-size: 1.1rem and font-weight: 700
5. THE Stat_Card SHALL apply --acc color to stat-num elements
6. THE Stat_Card SHALL display stat-label element with font-size: 0.65rem and --tm color
7. THE Stat_Card SHALL update dynamically when Flask_Backend provides new stats data

### Requirement 15: Markdown and LaTeX Rendering

**User Story:** As a student user, I want properly formatted mathematical equations and styled text in AI responses, so that physics concepts are clearly presented.

#### Acceptance Criteria

1. THE Markdown_Renderer SHALL convert markdown headings (##, ###) to HTML h2 and h3 elements
2. THE Markdown_Renderer SHALL convert **bold** syntax to strong elements with --t1 color
3. THE Markdown_Renderer SHALL convert *italic* syntax to em elements with --t2 color
4. THE Markdown_Renderer SHALL convert `code` syntax to code elements with --bg4 background and #f0b429 color
5. THE Markdown_Renderer SHALL convert code blocks (```) to pre/code elements with --bg4 background
6. THE MathJax SHALL render inline LaTeX ($...$) within message bubbles
7. THE MathJax SHALL render display LaTeX ($$...$$) as centered block equations

### Requirement 16: Hover and Focus States

**User Story:** As a student user, I want clear visual feedback when hovering over or focusing on interactive elements, so that I know what actions are available.

#### Acceptance Criteria

1. WHEN a user hovers over sidebar-btn elements, THE Animation_Controller SHALL apply --bg3 background and --border color
2. WHEN a user hovers over feature-card elements, THE Animation_Controller SHALL apply --acc-h background and translateY(-2px) transform
3. WHEN a user hovers over formula-card elements, THE Animation_Controller SHALL apply translateY(-8px) transform and increase border-left-width to 10px
4. WHEN a user hovers over send-btn, THE Animation_Controller SHALL apply #a0ccf8 background and scale(1.05) transform
5. WHEN a user hovers over msg-action-btn, THE Animation_Controller SHALL apply --bg4 background and --t1 color
6. WHEN a user hovers over auth-btn, THE Animation_Controller SHALL apply #a0ccf8 background and translateY(-1px) transform
7. WHEN a user focuses on auth-input, THE Animation_Controller SHALL apply --acc border-color and 3px box-shadow

### Requirement 17: Typing Indicator Animation

**User Story:** As a student user, I want an animated typing indicator when the AI is generating a response, so that I know the system is processing my question.

#### Acceptance Criteria

1. THE Chat_Container SHALL display typing-indicator element when isLoading state is true
2. THE typing-indicator SHALL contain three typing-dot elements with 7px dimensions
3. THE Animation_Controller SHALL apply typingBounce animation to typing-dot elements with 1.2s duration
4. THE Animation_Controller SHALL stagger animation-delay by 0.2s for each subsequent typing-dot
5. THE typingBounce animation SHALL translate dots vertically by -6px at 30% keyframe
6. THE typingBounce animation SHALL vary opacity between 0.4 and 1.0
7. WHEN AI response is received, THE Dashboard_System SHALL remove typing-indicator element

### Requirement 18: Responsive Layout Behavior

**User Story:** As a student user, I want the dashboard to adapt to different screen sizes, so that I can use it on various devices.

#### Acceptance Criteria

1. THE Responsive_Layout SHALL maintain sidebar width at 268px on viewports wider than 768px
2. THE Responsive_Layout SHALL set max-width: 95vw for modal elements on small viewports
3. THE Responsive_Layout SHALL apply max-width: 780px to messages container for optimal reading width
4. THE Responsive_Layout SHALL set feature-grid to 2-column layout on viewports wider than 520px
5. THE Responsive_Layout SHALL apply overflow-y: auto to sidebar and chat-container for vertical scrolling
6. THE Responsive_Layout SHALL maintain input-bar in fixed position at bottom across all viewport sizes
7. THE Responsive_Layout SHALL apply flex: 1 to main-content for remaining space allocation

### Requirement 19: Color Consistency and Theme Variables

**User Story:** As a developer, I want centralized CSS custom properties for colors, so that the theme can be easily maintained and modified.

#### Acceptance Criteria

1. THE Theme_Manager SHALL define --bg: #0d0d0d for primary background color
2. THE Theme_Manager SHALL define --bg2: #141414 for secondary background color
3. THE Theme_Manager SHALL define --bg3: #1e1e1e for tertiary background color
4. THE Theme_Manager SHALL define --bg4: #252525 for quaternary background color
5. THE Theme_Manager SHALL define --card: #181818 for card background color
6. THE Theme_Manager SHALL define --border: #2a2a2a for border color
7. THE Theme_Manager SHALL define --t1: #ececec for primary text color
8. THE Theme_Manager SHALL define --t2: #999 for secondary text color
9. THE Theme_Manager SHALL define --tm: #555 for muted text color
10. THE Theme_Manager SHALL define --acc: #7cb9f4 for primary accent color
11. THE Theme_Manager SHALL define --green: #4caf7d for success color
12. THE Theme_Manager SHALL define --red: #e05c5c for error color
13. THE Theme_Manager SHALL define --yellow: #f0b429 for warning color

### Requirement 20: Flask Backend Integration

**User Story:** As a developer, I want the enhanced frontend to work seamlessly with existing Flask routes and session management, so that no backend changes are required.

#### Acceptance Criteria

1. THE Template_Renderer SHALL receive username variable from Flask session
2. THE Template_Renderer SHALL receive stats dictionary from Flask_Backend containing total_questions and topics
3. THE Template_Renderer SHALL receive daily_tip string from Flask_Backend
4. THE Template_Renderer SHALL receive formula_sheet dictionary from Flask_Backend
5. THE Dashboard_System SHALL call /chat POST endpoint with message and history parameters
6. THE Dashboard_System SHALL call /quiz POST endpoint with topic parameter
7. THE Dashboard_System SHALL call /save_chat POST endpoint with chat_id, title, and messages parameters
8. THE Dashboard_System SHALL call /get_history GET endpoint to retrieve chat history
9. THE Dashboard_System SHALL call /get_bookmarks GET endpoint to retrieve saved bookmarks
10. THE Dashboard_System SHALL call /add_bookmark POST endpoint with role and content parameters
11. THE Dashboard_System SHALL call /delete_bookmark POST endpoint with id parameter
12. THE Dashboard_System SHALL call /get_stats GET endpoint to retrieve user statistics
13. WHEN session expires, THE Flask_Backend SHALL redirect to /login route
