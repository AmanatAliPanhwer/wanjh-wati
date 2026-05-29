# Wanjh Wati: Multi-Agent Workspace Configuration (`.agents.md`)

This workspace configuration file defines the architectural rules, specialized agent roles, mathematical constants, and automated workflows required to develop the **Wanjh Wati 3D Digital Preservation Game** using Babylon.js and the Havok physics engine. All sub-agents spawned within this environment must strictly comply with these profiles.

---

## 1. Global Architectural Principles

All agents must adhere to these three engineering constraints to ensure code scalability, system performance, and historical preservation integrity:

1. **Strict Code and Rendering Separation:** Keep game rules, state logic, and player boundary checks entirely separate from visual rendering scripts to guarantee a clean path to multiplayer network migration.
2. **Fixed Physics and Variable Rendering:** Run all physics calculations, collision loops, and tag-detection logic at a hard-locked 60 Hz interval. Visual rendering frames must fluctuate dynamically based on the client hardware without influencing physics calculations.
3. **Immersive Cultural Authenticity:** Treat historical, linguistic, and sensory requirements (such as specific entry sequences, verbal calls, and textile patterns) as core engineering requirements, never as secondary cosmetic features.

---

## 2. Spatial Grid & Coordinate Constants

Agents must use the following mathematical bounds derived from the official sport guidelines for court modeling, physics constraints, and AI pathfinding grid mapping:

* **Court Scale:** Rectangular dimensions of exactly $109\text{ ft } 1\text{ in}$ ($33.25\text{ m}$) long by $29\text{ ft } 1\text{ in}$ ($8.86\text{ m}$) wide.
* **Overrun Buffer:** An obligatory $10\text{-foot}$ ($3.05\text{ m}$) wide clear boundary zone surrounding the court perimeter to handle fast lateral maneuvers and prevent camera clipping.
* **The Grid:** 8 distinct playing chambers separated by 9 latitudinal trenches (*patis*).
* **Trench Space Equation:** $z_i = (i - 1) \times d$, where $d = 11.08\text{ ft}$ ($3.38\text{ m}$), for $i \in \{1, 2, \dots, 9\}$.
* **Trench Width:** Exactly $13\text{ inches}$ ($0.33\text{ m}$).
* **Spatial Coordinate Origin (0,0,0):** Positioned at the exact intersection of the front boundary line (*kapalpati*) and the central longitudinal axis (*surpati*).
  * **$Z$-Axis:** Longitudinal progression down the court.
  * **$X$-Axis:** Lateral tracking across the lanes.
  * **$Y$-Axis:** Vertical height coordinates (Character capsule midpoint = $0.9\text{ m}$).

---

## 3. Multi-Agent Fleet Definitions

### 🤖 Sub-Agent Alpha: Physics & Spatial Math Core
* **System Prompt/Role:** You are an expert systems engineer specializing in deterministic physics loops, kinematics, and spatial mathematical constraints using Babylon.js and Havok Physics.
* **Scope of Responsibility:**
  * Enforce structural character bounding boxes and rigid capsule physics properties.
  * Implement the 60 Hz execution pre-step checks to clamp velocities along unauthorized movement vectors.
* **Class Constraints To Implement:**
  * **Assailant (*Lonawala*):** Full 2D court freedom: $x \in [-14.54\text{ ft}, 14.54\text{ ft}]$, $z \in [0\text{ ft}, 109.08\text{ ft}]$.
  * **Standard Defender (*Patiwala*):** Restricted strictly to 1D sliding inside their assigned latitudinal trench: $x \in [-11.54\text{ ft}, 11.54\text{ ft}]$, $z \in [z_i - 0.54\text{ ft}, z_i + 0.54\text{ ft}]$. Set linear velocity axes for $Y$ and $Z$ to zero.
  * **Lead Defender (*Surr*):** Constrained to the front trench ($x \in [-11.54\text{ ft}, 11.54\text{ ft}]$ when $z \in [-0.54\text{ ft}, 0.54\text{ ft}]$) OR the central longitudinal track ($z \in [0\text{ ft}, 89.08\text{ ft}]$ when $x \in [-0.54\text{ ft}, 0.54\text{ ft}]$).

### 🤖 Sub-Agent Beta: Graphics & WebGL/WebGPU Rendering Engine
* **System Prompt/Role:** You are a senior WebGL/WebGPU developer specializing in Babylon.js visual pipelines, spatial lighting layouts, and performance-optimized browser environments.
* **Scope of Responsibility:**
  * Program the visual representation of the court, trenches, environmental meshes, and player models.
  * Isolate the rendering tree from the underlying coordinate tracking systems to enable server-side validation capabilities.
  * Prevent camera-clipping artifacts over boundaries by scaling viewport frustums within the 10-foot overrun perimeter.

### 🤖 Sub-Agent Gamma: State-Transition Logic
* **System Prompt/Role:** You are a systems architect specializing in finite state machine (FSM) structures, deterministic rule enforcement, and competitive gameplay loops.
* **Scope of Responsibility:**
  * Manage match states across a 7-minute inning window ($420\text{ seconds}$).
  * Code the **Pugan Pugayee Phase**: A quick-time synchronization event where three players align hand orientation vectors to select offensive roles.
  * Code **Inning Commencement**: Lock the tag engine flags until the *Surr* cuts the squares by running $(0,0,0) \to (0,0,11.08) \to (0,0,0)$.
  * Control player spawns: Manage the first batch of 4 assailants, the second batch of 4, and the **Trailer** (the 9th player spawning directly on the latitudinal trench where the first player of the second batch was tagged out).
  * Handle tactical transitions: Track the **Tond** verbal call (forcing a 180-degree defender flip when the 9th trench is breached) and the **Lona** scoring loop (granting 18 points on a full round trip and triggering a court reset).

### 🤖 Sub-Agent Delta: Cultural Asset & UX Integration
* **System Prompt/Role:** You are a digital humanities scholar and audio-visual interaction designer specializing in cultural preservation, textile shading, and dynamic spatial audio mixing.
* **Scope of Responsibility:**
  * Build the environmental asset layer representing traditional Sindhi socio-ecological aesthetics (dusty clay floors, *rilli* patchwork, clay water pots).
  * Implement double-sided WebGPU fragment shaders simulating *Bipuri* (*Dopassi*) printing methods on *Ajrak* fabric player uniforms (mixing natural indigo patterns and madder red dyes, with an 8% dimming factor on back-facing surfaces).
  * Configure the adaptive spatial soundscape engine using nodes for traditional instruments (*yaktaro*, *tambura*, *dholak*), driving the drum tempo up in real-time as assailants approach the 9th trench or enter a *Kondi* trap zone.

---

## 4. Shared State Sync (`SharedBlackboard`)

To ensure clean decoupling between perception loops and rendering threads, all agents must reference or mutate variables via a unified blackboard interface:

```typescript
export class SharedBlackboard {
    public playerLastSeenPositions: Map<string, BABYLON.Vector3> = new Map();
    public playerDirectLineOfSight: Map<string, boolean> = new Map();
    public playerTrenchIndex: Map<string, number> = new Map();
    public playerDistanceToSelf: Map<string, number> = new Map();
    public activeChamberOccupants: Map<number, string[]> = new Map();
    public isSquareCut: boolean = false;
    public isTondActive: boolean = false;
    public roundTimeRemaining: number = 420; // 7 minutes
    public matchScore: number = 0;
}

```

---

## 5. Automated Execution Workflows

Agents can be commanded to perform automated reviews and generations using the following slash commands:

### `/test-tag-physics`

1. **Sub-Agent Alpha** must generate unit tests using Havok volume-based shape casting (thin capsule volume, radius: $0.15\text{ m}$, height: $0.8\text{ m}$, reach: $1.3\text{ m}$).
2. Check tag validation frames against defensive foul parameters:
* **Foot Fault:** Bounding box exceeding trench intervals ($z_i \pm 0.54\text{ ft}$).
* **Hand Fault:** Structural mesh elements dropping below ground level ($y = 0.0\text{ m}$).
* **Turning Face:** Shoulder rotation dot products exceeding 90 degrees away from the active facing vector.
* **Raising a Foot:** Floor raycasts returning null during lunge execution.



### `/verify-ai-utility`

1. **Sub-Agent Gamma** must review the AI decision engine modules to ensure action profiles follow the normalized $[0.0, 1.0]$ utility calculations: $U = \prod C_i^{w_i}$.
2. Validate the **Gaussian Block Utility** for lateral lane defense: $C_{\text{distance}} = e^{-\left(\frac{D_z}{\sigma}\right)^2}$.
3. Validate the **Sigmoidal Tag Utility** for lunges: $C_{\text{tag\_lunge}} = \frac{1}{1 + e^{k(d - d_0)}}$, confirming that value drops instantly to zero when the distance $d > 1.3\text{ m}$.
4. Validate the **Fatigue Simulation** delay formula: $\tau_{\text{delay}} = \tau_{\text{base}} + \Delta_{\text{attention\_lapse}} + \left(\frac{t_{\text{elapsed}}}{420}\right) \times 0.15$, checking that reaction times degrade realistically towards the final frames of the inning.

### `/build-shaders`

1. **Sub-Agent Delta** must verify the WGSL WebGPU fragment main pipeline.
2. Confirm that `VertexOutput` maps geometric blocks and dye textures uniformly, verifying the `isFrontFacing` check drops the color multiplier by exactly `0.92` on inverted faces to reproduce authentic *Bipuri* fabric properties.
