# Design Document: Interactive Virtual Laboratory Platform

## Overview

The Interactive Virtual Laboratory Platform transforms the existing PhysicsAI static simulation system into a comprehensive, testable, and measurable virtual laboratory environment. This design preserves all existing functionality while adding interactive components, real-time physics calculations, measurement instruments, fault simulation, AI-powered guidance, and scientific validation capabilities.

### System Goals

1. **Interactivity**: Enable students to drag-and-drop components, wire circuits, and manipulate experimental setups
2. **Measurement**: Provide accurate virtual instruments (multimeters, oscilloscopes, spectrometers) with realistic precision
3. **Validation**: Automatically verify experimental results against theoretical physics formulas
4. **Guidance**: Integrate AI assistance for explanations, error detection, and learning support
5. **Extensibility**: Support future expansion to chemistry, biology, and engineering domains
6. **Stability**: Maintain system reliability with comprehensive error handling and state management

### Design Principles

- **Backend-First State Management**: All experiment state lives on the backend as the single source of truth
- **Modular Architecture**: Each lab is an independent plugin with shared core engines
- **Performance-Optimized**: GPU-accelerated rendering, Web Workers for physics, debounced interactions
- **Domain-Agnostic Core**: Physics-specific logic isolated from the extensible experiment engine
- **Progressive Enhancement**: Graceful degradation when WebGL, AI, or network features are unavailable


## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Frontend - Next.js 14 React"
        UI[Lab UI Components]
        Canvas[Canvas/WebGL Renderer]
        StateManager[Frontend State Manager]
        ComponentLib[Component Library]
        Instruments[Measurement Instruments]
    end
    
    subgraph "Backend - FastAPI Python"
        API[REST API + WebSocket]
        ExpEngine[Experiment Engine]
        PhysicsCalc[Physics Calculator]
        Validator[Formula Validator]
        AIManager[AI Lab Assistant - Gemini]
        Telemetry[Telemetry System]
        StateStore[State Store - SQLite]
    end
    
    subgraph "Shared Libraries"
        MatterJS[Matter.js Physics]
        ThreeJS[Three.js / React Three Fiber]
    end
    
    UI --> StateManager
    StateManager <-->|REST + WebSocket| API
    Canvas --> ThreeJS
    Canvas --> MatterJS
    
    API --> ExpEngine
    API --> AIManager
    ExpEngine --> PhysicsCalc
    ExpEngine --> Validator
    ExpEngine --> Telemetry
    ExpEngine --> StateStore
    
    AIManager --> Validator
    Telemetry --> StateStore
```

### Frontend Architecture

**Component Hierarchy:**

```
App (Next.js)
├── LabSelectionPage
│   └── LabCard[] (10 existing labs + new experiments)
│
└── LabExperimentPage
    ├── TheoryPanel (collapsible)
    │   ├── ObjectiveSection
    │   ├── FormulaSection (LaTeX rendering)
    │   ├── PrincipleSection
    │   ├── ApplicationSection
    │   ├── SafetySection
    │   └── AIExplanationButton
    │
    ├── ExperimentWorkspace
    │   ├── ComponentLibraryPanel
    │   │   ├── ComponentCategory[]
    │   │   └── DraggableComponent[]
    │   │
    │   ├── CircuitCanvas (Canvas/WebGL)
    │   │   ├── PlacedComponent[]
    │   │   ├── Wire[]
    │   │   ├── ParticleSystem (electron flow, photons)
    │   │   └── VisualEffects (heat, glow, sparks)
    │   │
    │   └── MeasurementPanel
    │       ├── Multimeter
    │       ├── Oscilloscope
    │       ├── Spectrometer
    │       └── CustomInstrument[]
    │
    ├── TestingControlPanel
    │   ├── RunButton
    │   ├── PauseButton
    │   ├── ResetButton
    │   ├── ElapsedTimer
    │   └── FaultSimulatorControls
    │
    ├── ResultAnalysisPanel
    │   ├── ObservationTable
    │   ├── GraphVisualization
    │   ├── PercentageErrorDisplay
    │   ├── AccuracyMeter
    │   ├── AIObservations
    │   └── ExportPDFButton
    │
    └── AIAssistantPanel (floating)
        ├── ChatInterface
        ├── HintDisplay
        ├── VivaQuestions
        └── ModeSelector (Beginner/Advanced)
```

### Backend Architecture

**Module Structure:**

```
backend/
├── main.py (FastAPI app, existing endpoints preserved)
├── lab_engine/
│   ├── __init__.py
│   ├── experiment_engine.py (domain-agnostic core)
│   ├── physics_calculator.py (physics-specific calculations)
│   ├── state_manager.py (backend state store)
│   ├── validation_engine.py (formula verification)
│   ├── fault_simulator.py (error condition injection)
│   └── telemetry_system.py (measurement logging)
│
├── lab_plugins/
│   ├── __init__.py
│   ├── base_plugin.py (plugin interface)
│   ├── ohms_law_plugin.py
│   ├── lens_formula_plugin.py
│   ├── electromagnetic_induction_plugin.py
│   └── ... (other experiment plugins)
│
├── ai_lab_assistant/
│   ├── __init__.py
│   ├── assistant_manager.py (integrates with existing ai_manager.py)
│   ├── hint_generator.py
│   ├── observation_generator.py
│   └── viva_generator.py
│
└── orm.py (existing, extended with lab tables)
```

### State Management Architecture

**State Flow:**

```mermaid
sequenceDiagram
    participant UI as Frontend UI
    participant FSM as Frontend State Manager
    participant API as Backend API
    participant BSM as Backend State Manager
    participant DB as SQLite Database
    
    UI->>FSM: User action (place component)
    FSM->>API: POST /lab/state/update
    API->>BSM: Validate & apply state change
    BSM->>DB: Persist state
    BSM->>API: Return confirmed state
    API->>FSM: State update response
    FSM->>UI: Re-render with new state
    
    Note over FSM,BSM: Backend is source of truth
    
    API->>FSM: WebSocket: Real-time measurement update
    FSM->>UI: Update instruments
```

**State Structure:**

```typescript
interface ExperimentState {
  sessionId: string;
  userId: string;
  experimentType: string;
  status: 'idle' | 'running' | 'paused' | 'completed';
  elapsedTime: number; // milliseconds
  components: PlacedComponent[];
  wires: Wire[];
  measurements: Measurement[];
  faults: FaultCondition[];
  validationResults: ValidationResult[];
  lastUpdated: number; // timestamp
}

interface PlacedComponent {
  id: string;
  type: string; // 'resistor', 'capacitor', 'battery', etc.
  position: { x: number; y: number };
  properties: Record<string, number>; // resistance, voltage, etc.
  connections: string[]; // IDs of connected components
  state: 'normal' | 'overload' | 'failed';
}

interface Wire {
  id: string;
  from: { componentId: string; terminal: string };
  to: { componentId: string; terminal: string };
  current: number;
  broken: boolean;
}

interface Measurement {
  timestamp: number;
  instrumentType: string;
  quantity: string; // 'voltage', 'current', 'resistance', etc.
  value: number;
  unit: string;
  location: string; // component ID or node
}
```


## Components and Interfaces

### Frontend Components

#### 1. TheoryPanel Component

**Purpose**: Display experiment theory, formulas, principles, and AI explanations

**Props:**
```typescript
interface TheoryPanelProps {
  experimentType: string;
  objective: string;
  formulas: Formula[];
  principle: string;
  applications: string[];
  safetyInstructions: string[];
  onRequestAIExplanation: () => void;
}

interface Formula {
  latex: string;
  variables: { symbol: string; meaning: string; unit: string }[];
  description: string;
}
```

**State:**
- `expanded: boolean` - Panel collapse state
- `aiExplanationActive: boolean` - AI mode toggle
- `selectedSection: string | null` - Currently expanded section

**Key Methods:**
- `renderLatex(formula: string): ReactNode` - Render LaTeX with fallback
- `toggleSection(sectionId: string): void` - Expand/collapse sections
- `requestAIExplanation(): void` - Trigger AI assistant

---

#### 2. CircuitCanvas Component

**Purpose**: Interactive canvas for component placement, wiring, and visualization

**Props:**
```typescript
interface CircuitCanvasProps {
  components: PlacedComponent[];
  wires: Wire[];
  isRunning: boolean;
  measurements: Measurement[];
  onComponentPlace: (component: PlacedComponent) => void;
  onComponentDelete: (id: string) => void;
  onWireCreate: (wire: Wire) => void;
  onWireDelete: (id: string) => void;
}
```

**State:**
- `draggedComponent: Component | null` - Component being dragged
- `wireInProgress: { from: Terminal } | null` - Wire being drawn
- `selectedComponent: string | null` - Selected component ID
- `hoveredComponent: string | null` - Hovered component for tooltip

**Key Methods:**
- `handleDrop(position: {x, y}, component: Component): void` - Place component
- `startWire(terminal: Terminal): void` - Begin wire connection
- `completeWire(terminal: Terminal): void` - Finish wire connection
- `snapToGrid(position: {x, y}): {x, y}` - Snap to connection points
- `renderParticles(): void` - Render electron flow animations
- `renderVisualEffects(): void` - Render heat, glow, sparks

**Rendering Strategy:**
- Use Canvas 2D API for circuit diagram and wires
- Use WebGL (via Three.js) for particle effects with Canvas fallback
- Batch draw operations to execute once per animation frame (60 FPS)
- Offload particle calculations to Web Worker if count > 1000

---

#### 3. MeasurementInstrument Component

**Purpose**: Display real-time measurements with instrument-specific UI

**Props:**
```typescript
interface MeasurementInstrumentProps {
  type: 'multimeter' | 'oscilloscope' | 'spectrometer' | 'custom';
  measurements: Measurement[];
  range: { min: number; max: number };
  precision: number;
  unit: string;
  onProbePlace?: (location: string) => void;
}
```

**State:**
- `currentValue: number` - Latest measurement
- `history: number[]` - Last 100 values for oscilloscope
- `probeLocation: string | null` - Where probe is placed

**Key Methods:**
- `updateValue(measurement: Measurement): void` - Update display
- `formatValue(value: number): string` - Format with precision
- `renderDisplay(): ReactNode` - Render instrument-specific UI
- `checkOverflow(value: number): boolean` - Detect out-of-range

**Instrument-Specific Rendering:**
- **Multimeter**: 7-segment digital display
- **Oscilloscope**: Waveform graph with time/voltage axes
- **Spectrometer**: Wavelength spectrum visualization

---

#### 4. TestingControlPanel Component

**Purpose**: Control experiment execution (run, pause, reset)

**Props:**
```typescript
interface TestingControlPanelProps {
  status: 'idle' | 'running' | 'paused' | 'completed';
  elapsedTime: number;
  onRun: () => void;
  onPause: () => void;
  onReset: () => void;
  canModify: boolean;
}
```

**State:**
- `timerDisplay: string` - Formatted elapsed time

**Key Methods:**
- `formatTime(ms: number): string` - Format as MM:SS.mmm
- `handleRun(): void` - Start/resume experiment
- `handlePause(): void` - Pause experiment
- `handleReset(): void` - Reset to initial state

---

#### 5. ResultAnalysisPanel Component

**Purpose**: Display experimental results, graphs, and AI observations

**Props:**
```typescript
interface ResultAnalysisPanelProps {
  measurements: Measurement[];
  validationResults: ValidationResult[];
  aiObservations: string;
  accuracyScore: number;
  onExportPDF: () => void;
}
```

**State:**
- `selectedGraph: string` - Currently displayed graph
- `observationTable: TableRow[]` - Formatted measurement data

**Key Methods:**
- `calculatePercentageError(experimental: number, theoretical: number): number`
- `generateGraph(data: Measurement[]): GraphData`
- `formatObservationTable(): TableRow[]`
- `exportToPDF(): void` - Generate PDF report

---

### Backend Interfaces

#### 1. ExperimentEngine Interface

**Purpose**: Domain-agnostic experiment execution engine

```python
class ExperimentEngine(ABC):
    @abstractmethod
    def initialize(self, config: ExperimentConfig) -> ExperimentState:
        """Initialize experiment with configuration"""
        pass
    
    @abstractmethod
    def execute_step(self, state: ExperimentState, delta_time: float) -> ExperimentState:
        """Execute one simulation step"""
        pass
    
    @abstractmethod
    def validate_state_transition(self, current: ExperimentState, next: ExperimentState) -> bool:
        """Validate state transition is legal"""
        pass
    
    @abstractmethod
    def get_measurements(self, state: ExperimentState) -> List[Measurement]:
        """Extract current measurements from state"""
        pass
    
    @abstractmethod
    def detect_faults(self, state: ExperimentState) -> List[FaultCondition]:
        """Detect error conditions in current state"""
        pass
```

---

#### 2. PhysicsCalculator Interface

**Purpose**: Physics-specific calculations (Ohm's Law, Lens Formula, etc.)

```python
class PhysicsCalculator:
    def calculate_ohms_law(self, voltage: float, resistance: float) -> float:
        """Calculate current using V = IR"""
        if resistance == 0:
            raise ValueError("Resistance cannot be zero")
        return voltage / resistance
    
    def calculate_power(self, voltage: float, current: float) -> float:
        """Calculate power using P = VI"""
        return voltage * current
    
    def calculate_lens_formula(self, object_distance: float, focal_length: float) -> float:
        """Calculate image distance using 1/f = 1/v + 1/u"""
        if object_distance == focal_length:
            raise ValueError("Object at focal point")
        return (object_distance * focal_length) / (object_distance - focal_length)
    
    def calculate_faradays_law(self, flux_change: float, time_interval: float) -> float:
        """Calculate induced EMF using ε = -dΦ/dt"""
        if time_interval == 0:
            raise ValueError("Time interval cannot be zero")
        return -flux_change / time_interval
    
    # ... additional physics formulas
```

---

#### 3. ValidationEngine Interface

**Purpose**: Verify experimental results against theoretical formulas

```python
class ValidationEngine:
    def validate_ohms_law(self, voltage: float, current: float, resistance: float, tolerance: float = 0.05) -> ValidationResult:
        """Validate V = IR within tolerance"""
        expected_voltage = current * resistance
        error = abs(voltage - expected_voltage) / expected_voltage
        
        return ValidationResult(
            formula="Ohm's Law (V = IR)",
            passed=error <= tolerance,
            percentage_error=error * 100,
            expected_value=expected_voltage,
            actual_value=voltage
        )
    
    def validate_kirchhoffs_current_law(self, currents: List[float], tolerance: float = 0.02) -> ValidationResult:
        """Validate ΣI = 0 within tolerance"""
        total = sum(currents)
        error = abs(total) / max(abs(c) for c in currents)
        
        return ValidationResult(
            formula="Kirchhoff's Current Law (ΣI = 0)",
            passed=error <= tolerance,
            percentage_error=error * 100,
            expected_value=0.0,
            actual_value=total
        )
    
    # ... additional validation methods
```

---

#### 4. FaultSimulator Interface

**Purpose**: Inject realistic error conditions

```python
class FaultSimulator:
    def inject_short_circuit(self, state: ExperimentState, node_a: str, node_b: str) -> ExperimentState:
        """Create short circuit between two nodes"""
        pass
    
    def inject_reverse_polarity(self, state: ExperimentState, component_id: str) -> ExperimentState:
        """Reverse polarity of polarized component"""
        pass
    
    def inject_component_overload(self, state: ExperimentState, component_id: str) -> ExperimentState:
        """Simulate component overload condition"""
        pass
    
    def inject_thermal_overload(self, state: ExperimentState, component_id: str) -> ExperimentState:
        """Simulate thermal overload with visual effects"""
        pass
    
    def inject_wire_break(self, state: ExperimentState, wire_id: str) -> ExperimentState:
        """Break wire connection"""
        pass
```

---

#### 5. AILabAssistant Interface

**Purpose**: AI-powered guidance and explanations

```python
class AILabAssistant:
    def __init__(self, gemini_client):
        self.client = gemini_client
    
    async def explain_step(self, step: str, context: ExperimentState) -> str:
        """Provide explanation for experiment step"""
        pass
    
    async def detect_error(self, state: ExperimentState) -> Optional[ErrorHint]:
        """Detect configuration errors and provide hints"""
        pass
    
    async def generate_observations(self, measurements: List[Measurement], validations: List[ValidationResult]) -> str:
        """Generate scientific observations from results"""
        pass
    
    async def generate_viva_questions(self, experiment_type: str, results: ExperimentState) -> List[VivaQuestion]:
        """Generate 3-5 viva voce questions"""
        pass
    
    async def provide_conclusion(self, state: ExperimentState) -> str:
        """Provide lab conclusion summary"""
        pass
```

