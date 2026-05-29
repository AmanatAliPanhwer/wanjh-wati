Wanjh Wati: Architectural, Computational, and Cultural Framework for the 3D Digital Preservation of Sindh's Traditional SportTraditional indigenous games are vital repositories of cultural heritage, community cohesion, and cognitive-motor agility. In the province of Sindh, Pakistan, the ancient tag sport of Wanjh Wati—historically known as Atya Patya in certain Indian regions and recognized under several nomenclature variations across the Indo-Pacific—has brought communities together at seasonal festivals, shrines, and local tournaments for generations. Despite its deep cultural footprint, Wanjh Wati has experienced a severe decline driven by rapid urbanization, an influx of globalized Western sports, and a critical lack of institutional funding and physical resources.Migrating this sport into a three-dimensional (3D) digital environment using modern browser-based rendering technologies offers a highly interactive, globally accessible means of digital preservation. However, translating the physical boundaries, tactical "feints," and rules of Wanjh Wati into a performant web-based application requires a highly structured systems-engineering approach. This report outlines the spatial mathematics, physical constraints, 3D web-rendering technologies, and advanced Artificial Intelligence (AI) architectures required to build a production-ready, browser-based 3D digital adaptation of Wanjh Wati.Historical Genealogy, Cultural Significance, and Socio-Ecological ContextDocumenting the historical lineage and cultural context of Wanjh Wati is essential to successfully translating its mechanics into a digital framework. The sport represents an ancient physical discipline, with its structural equivalent, Atya Patya, mentioned in classical literature such as the Natṟiṇai written before 300 AD. Historically used as combat training for soldiers during the Chola dynasty, the sport is defined by rapid lateral movements, feints, and spatial obstruction.Over centuries, this "militant chase" sport spread across South and Southeast Asia, evolving into several closely related regional variations. In the Bengal region, the game is played as Dari Bandha, where the attacking team's objective is conceptualized as "stealing salt" from the court and returning it safely to the starting area. In Southeast Asia, similar mechanics are found in the Indonesian Gobak Sodor (or Galah Asin), the Malaysian Galah Panjang (also known as Toi or Belon Acah), the Myanmar Htote See Toe, and the Philippine Patintero.RegionRegional NomenclatureStructural Variations and Distinct MechanicsSindh (Pakistan)Wanjh Wati (or Wanjhvati)Standard 9-player grid, high-velocity axial chasing, and verbal "Tond" calls.Maharashtra (India)Atya PatyaFormalized 9-player system governed by national sport federations.Tamil Nadu (India)Killithattu (or Klithatu)Mentioned in Sangam literature; historically utilized for military combat drilling.Bengal (South Asia)Dari Bandha (or Dariabandha)Narrative-driven design centered on "stealing" and "retrieving" salt across guarded lanes.MalaysiaGalah Panjang (or Toi / Belon Acah)Dynamic court sizing based on player count; features single-leg jumping requirements.IndonesiaGobak Sodor (or Galah Asin)Uses a central longitudinal defender to actively block crossing assailants.Sri LankaKili ThadthuStrict grid-based tag mechanics with localized lane restrictions.Wanjh Wati's modern cultural footprint is deeply tied to the social fabric of rural Sindh, where matches are traditionally held on local grounds such as Bhirandiyara during moonlit nights and seasonal Sufi festivals (Urs). These events are highly sensory, accompanied by epic poetry recitations, dynamic folk dances, and the rhythmic beats of copper drums and dholaks.However, the preservation of the sport faces significant socio-economic challenges. Mumtaz Shoro, president of the Sindh Wanj Watti Association, has highlighted that local tournaments operate with minimal support, noting instances where organizers received as little as 10,000 PKR to run three-day events, leaving players from humble backgrounds without decent equipment. Consequently, exceptional athletes like Hakim Ali from Sanghar, who has earned 42 medals across the Sindh and National Games in traditional sports like Kabaddi and Wanjh Wati, must continue working as subsistence farmers due to a lack of institutional infrastructure.Furthermore, traditional sports in the region are deeply tied to local ecological systems. The water of the Indus River is not only central to Sindhi cultural life and traditional crafts, such as the water-intensive, 21-stage natural dyeing of Ajrak fabrics, but also to play. Traditional children's games like "Bol Meri Machhli, Kitna Pani?" ("Tell Me Fish, How Much Water?") have transitioned from lighthearted playground chants into striking metaphors for modern ecological challenges, including the devastating floods and rising water levels affecting vulnerable rural communities in Sindh. Integrating these cultural and ecological elements into a digital medium provides a powerful way to preserve the memory and identity of these communities.Mathematical Formalization of the Playfield and Spatial ParametersAccurately translating Wanjh Wati into a WebGL or WebGPU physics environment requires a mathematically rigorous 3D model of its physical court. The playfield is a highly structured grid that defines the spatial limits and valid movement vectors for both teams.Spatial Coordinates and Dimension ParametersThe playfield is a rectangular court measuring exactly $109\text{ ft } 1\text{ in}$ ($33.25\text{ m}$) in length and $29\text{ ft } 1\text{ in}$ ($8.86\text{ m}$) in width. This area is surrounded by a mandatory $10\text{-foot}$ ($3.05\text{ m}$) clear boundary zone to accommodate player overrun and prevent camera-clipping artifacts during fast-paced play.The court is bisected longitudinally by a central trench, known as the surpati, and crossed by nine perpendicular trenches, or patis, which create a grid of eight playing chambers.       Kapalpati (Front Trench / Start)
+----------------------#----------------------+  y = 0.9 m (capsule midpoint)
|                      #                      |
|      Chamber 1       #      Chamber 1       |
|                      #                      |
+----------------------#----------------------+  z_1 = 0.0 m (Pati 1)
|                      #                      |
|                      #                      |
|                      #                      |
+----------------------#----------------------+  z_2 = 11.08 ft (Pati 2)
|                      #                      |
|                      #                      |
|                      #                      |
:                      #                      :
:                      #                      :  [Intervals of 11.08 ft]
|                      #                      |
+----------------------#----------------------+  z_9 = 89.08 ft (Pati 9)
|      Chamber 8       #      Chamber 8       |
|                      #                      |
+----------------------#----------------------+  y = 0.0 m (court floor)
       Lonapati (Back Trench / End)
The game's coordinate system is established with the origin $(0, 0, 0)$ placed at the intersection of the front boundary line (kapalpati) and the central longitudinal axis of the surpati. The $Z$-axis aligns with longitudinal progression down the court, the $X$-axis represents lateral movement across the lanes, and the $Y$-axis captures vertical height to handle jump mechanics.The longitudinal coordinates for the nine latitudinal trenches are placed at precise intervals:$$z_i = (i - 1) \times d \quad \text{for } i \in \{1, 2, \dots, 9\}$$where the trench-spacing interval is $d = 11.08\text{ ft}$ ($3.38\text{ m}$). The width of each trench is exactly $13\text{ inches}$ ($0.33\text{ m}$).To enforce these spatial constraints programmatically, the engine runs continuous boundary checks during each update tick:Player ClassPermitted Spatial BoundsMathematical Boundary ConstraintGameplay PurposeAssailant (Lonawala)Whole court area and outer boundaries.$x \in [-14.54\text{ ft}, 14.54\text{ ft}]$, $z \in [0\text{ ft}, 109.08\text{ ft}]$.Allows complete freedom of movement within the active playing field.Standard Defender (Patiwala)Restricted to their assigned latitudinal trench.$x \in [-11.54\text{ ft}, 11.54\text{ ft}]$, $z \in [z_i - 0.54\text{ ft}, z_i + 0.54\text{ ft}]$.Restricts movement to a single horizontal lane to block passing assailants.Lead Defender (Surr)The front trench and the central longitudinal lane.$z \in [0\text{ ft}, 89.08\text{ ft}]$ if $x \in [-0.54\text{ ft}, 0.54\text{ ft}]$; or $x \in [-11.54\text{ ft}, 11.54\text{ ft}]$ if $z \in [-0.54\text{ ft}, 0.54\text{ ft}]$.Provides longitudinal mobility to chase players and assist defenders.Gameplay Systems and State-Transition MechanicsTranslating Wanjh Wati into a digital game requires codifying its rules and traditional match flow into clear gameplay loops.+---------------------------------------------------------------------------------+
|                                 MATCH INITIATION                                |
|   "Pugan Pugayee" (Toss Phase): 3 players face palms up/down to decide roles    |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                                INNING COMMENCEMENT                              |
|           Lead Defender (Surr) must run (0,0,0) -> (0,0,11.08) -> (0,0,0)        |
|                  to "Cut the Squares" and enable tagging ability                |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                              ASSAILANT ENTRY LOOP                               |
|   - First Batch: 4 active Assailants enter from the front boundary              |
|   - Second Batch: Remaining 4 active Assailants enter                           |
|   - Trailer: Last player enters at the exact trench of the first batch's tag    |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                              ACTIVE GAMEPLAY TICK                               |
|   Assailants advance down chambers while Defenders slide laterally to tag       |
+---------------------------------------------------------------------------------+
                                         |
            +----------------------------+----------------------------+
            |                                                         |
            v                                                         v
+---------------------------------------+                 +-----------------------+
|            TAG DETECTED               |                 |    CROSSING COMPLETED |
|   Evaluates physics contact frames    |                 |  Assailant reaches    |
|   for defensive foot/hand faults      |                 |  the ninth trench     |
+---------------------------------------+                 +-----------------------+
            |                                                         |
      +-----+-----+                                                   v
      |           |                                       +-----------------------+
  Tag Valid   Tag Invalid                                 |  Assailant calls      |
      |           |                                       |  "Tond" to rotate     |
      v           v                                       |  Defenders 180 deg    |
+-----------+ +-----------+                               +-----------------------+
| Assailant | | Tag void; |                                           |
| declared  | | gameplay  |                                           v
| "Out"     | | continues |                               +-----------------------+
+-----------+ +-----------+                               |   RETREAT TO START    |
                                                          |  Complete return      |
                                                          |  scores a "Lona"      |
                                                          |  worth 18 points      |
                                                          +-----------------------+
Match Initiation: The Pugan Pugayee PhaseBefore play begins, a traditional role-selection phase called Pugan Pugayee (or Cakana in central regions) is conducted to determine which team starts on offense or defense. In this phase, three players simultaneously present one hand facing either upward or downward. If one player’s hand orientation differs from the other two, that player is temporarily sidelined; this process repeats until a single "It" team is selected to defend.The digital version recreates this as a synchronized, quick-time mini-game. Players must quickly match or mismatch on-screen hand indicators. The winning team gains the choice of role, mapping a traditional community ritual directly into a modern gameplay loop.Active Inning Progression and the Trailer RoleAn active inning lasts exactly seven minutes. At the start, the first batch of four assailants (lonawale) gathers at the kapalpati (front boundary). Once play begins, the remaining four assailants of the second batch enter the court.The final ninth player, designated as the trailer, enters the court at a strategic moment: they must enter from the exact latitudinal trench where the first assailant of the second batch was tagged out, adding a dynamic tactical shift to the standard entry rules.Tactical Transitions: Tond and LonaAs assailants advance, they score one point for each perpendicular trench they successfully cross.The "Tond" Mechanic: When the lead assailant successfully crosses the ninth trench (lonapati), they must stand behind the final defender and trigger a "Tond" call. This call forces all defenders to immediately rotate 180 degrees to face the rear of the court, allowing them to defend against returning "down" players on their journey back. If an assailant crosses a trench in the "up" direction before "Tond" has been legally triggered, a foul is committed, and the crossing is voided.The "Lona" Mechanic: If an assailant successfully traverses all nine trenches in both directions (completing the round trip), a Lona is scored. This achievement awards the attacking team 18 points. Once a Lona is declared, all active, non-eliminated assailants are reset to the starting line, the lead defender must re-cut the squares, and play resumes for the remainder of the 7-minute inning.Enforcing Rules and Foul StatesTo ensure fair play, the engine must actively monitor and enforce defensive faults. A tag executed by a defender is ruled void if any of the following physical violations are detected during the contact frame :Foot Fault: The defender's bounding box steps even partially outside their designated trench.Hand Fault: Any part of the defender’s body other than their feet touches the ground plane (i.e., falling or diving).Turning Face: The defender rotates their shoulders more than 90 degrees away from their active facing direction, evaluated using vector dot-product checks.Raising a Foot: The defender lifts a foot completely off the ground, tracked using raycasting from the character's feet to the court floor.Additionally, the engine must monitor the Kondi (or ring) state, which occurs when the surr and a standard defender trap two or more active assailants within a single chamber. When caught in a Kondi, the trapped players must keep both feet entirely within the boundaries of the ring and the sidelines, and are penalized if they step out of bounds while trying to escape.Technical Systems Architecture: Browser Rendering and Physics EnginesChoosing the right 3D rendering framework is critical to achieving stable performance and accurate physics handling in a browser-based game.Browser Engine EvaluationSelecting the optimal web-graphics engine requires balancing performance, developer tools, and built-in systems.Three.js: While Three.js is lightweight and widely used for creative web experiences, it is primarily a rendering library rather than a full game engine. Using it would require manually integrating and maintaining external libraries for physics, spatial audio, and state management, increasing the risk of version conflicts and performance bottlenecks.PlayCanvas: This engine offers a powerful cloud-hosted editor and a compact runtime, making it great for rapid prototyping. However, its reliance on hosted web tools makes offline development and custom build pipelines more complex.Babylon.js: As a robust, fully featured 3D game engine, Babylon.js is highly suited for Wanjh Wati. It provides first-class TypeScript support, built-in spatial audio, and native integration with the high-performance Havok physics engine, making it the ideal framework to handle the game's complex rules and fast-paced interactions.Implementing Physical Constraints in Babylon.jsTo capture the authentic feel of Wanjh Wati, the physics engine must strictly enforce the movement restrictions of each player class.1D Lateral Movement for Standard DefendersStandard defenders can only slide left and right within their designated latitudinal trenches. This constraint is implemented by setting the defender's physical mass, freezing their angular inertia to prevent rotation, and clearing their lateral velocity axes during the physics loop :TypeScriptexport class DefenderPhysicsController {
    private mesh: BABYLON.Mesh;
    private aggregate: BABYLON.PhysicsAggregate;
    private assignedZ: number;

    constructor(mesh: BABYLON.Mesh, zPosition: number, scene: BABYLON.Scene) {
        this.mesh = mesh;
        this.assignedZ = zPosition;

        // Initialize a capsule physics body for the defender
        this.aggregate = new BABYLON.PhysicsAggregate(
            this.mesh,
            BABYLON.PhysicsShapeType.CAPSULE,
            { mass: 75, friction: 0.2, restitution: 0.0 },
            scene
        );

        const body = this.aggregate.body;
        body.disablePreStep = false;

        // Lock all rotational axes to keep the defender facing forward
        body.setMassProperties({
            inertia: BABYLON.Vector3.ZeroReadOnly
        });

        // Lock movement to the horizontal X-axis on every physics tick
        scene.onBeforeRenderObservable.add(() => {
            const currentVelocity = new BABYLON.Vector3();
            body.getLinearVelocityToRef(currentVelocity);

            // Cancel out movement along the Y (vertical) and Z (longitudinal) axes
            body.setLinearVelocity(new BABYLON.Vector3(currentVelocity.x, 0, 0));

            // Constrain the defender's position to their assigned trench line
            this.mesh.position.z = this.assignedZ;
            this.mesh.position.y = 0.9; // Keeps the character grounded at half-height

            // Enforce lateral boundary limits (23 ft 1 in total width / 2)
            if (Math.abs(this.mesh.position.x) > 11.54) {
                this.mesh.position.x = Math.sign(this.mesh.position.x) * 11.54;
                body.setLinearVelocity(BABYLON.Vector3.ZeroReadOnly);
            }
        });
    }
}
Frame-Rate Independent Tag Detection via Shape CastingSimple point raycasts can miss fast-moving targets, while bounding box overlaps can register unrealistic collisions during rapid lunges. To ensure accurate contact registration, the engine uses Shape Casting—which projects a 3D volume along a movement path—to detect precise contact points regardless of frame rate.TypeScriptexport class TagDetectionSystem {
    // Project a volume forward to detect accurate, high-speed tag contact
    public static checkLungeTag(
        defender: BABYLON.Mesh, 
        scene: BABYLON.Scene, 
        reachLength: number = 1.3
    ): BABYLON.Nullable<BABYLON.IParticlePhysicsBody> {
        const physicsEngine = scene.getPhysicsEngine();
        if (!physicsEngine) return null;

        const plugin = physicsEngine.getPhysicsPlugin() as BABYLON.HavokPlugin;
        if (!plugin) return null;

        const startPosition = defender.position.clone();
        // Project the tag volume forward in the defender's active facing direction
        const endPosition = startPosition.add(defender.forward.scale(reachLength));

        const shapeLocalResult = new BABYLON.ShapeCastResult();
        const hitWorldResult = new BABYLON.ShapeCastResult();

        // Model the tag reach using a thin capsule shape
        const tagVolumeShape = new BABYLON.PhysicsShape({
            type: BABYLON.PhysicsShapeType.CAPSULE,
            parameters: { radius: 0.15, height: 0.8 }
        }, scene);

        const hitDetected = plugin.shapeCast({
            shape: tagVolumeShape,
            rotation: defender.rotationQuaternion || BABYLON.Quaternion.Identity(),
            startPosition: startPosition,
            endPosition: endPosition,
            shouldHitTriggers: false
        }, shapeLocalResult, hitWorldResult);

        if (hitDetected && hitWorldResult.hasHit) {
            const hitBody = hitWorldResult.collidedBody;
            if (hitBody) {
                const objectName = hitBody.getObject().name;
                // Verify if the contacted physics body is an active assailant
                if (objectName.startsWith("assailant_") &&!objectName.includes("eliminated")) {
                    return hitBody;
                }
            }
        }
        return null;
    }
}
Cognitive NPC AI Architecture: Perception, Decision, and Feint ExecutionTo deliver an engaging and authentic single-player experience, the NPC AI must simulate the tactical positioning and fast reflexes of real players.Decoupling Perception from Decision LoopsTo maintain high performance and prevent AI behaviors from lagging behind the rendering thread, the system decouples Perception from Decision-Making. Rather than running expensive spatial queries on every frame, a centralized PerceptionService runs at a fixed frequency (e.g., 20 Hz). This service performs visibility and distance checks, caching the results on a shared blackboard that the AI uses to make decisions.TypeScriptexport class SharedBlackboard {
    public playerLastSeenPositions: Map<string, BABYLON.Vector3> = new Map();
    public playerDirectLineOfSight: Map<string, boolean> = new Map();
    public playerTrenchIndex: Map<string, number> = new Map();
    public playerDistanceToSelf: Map<string, number> = new Map();
    public activeChamberOccupants: Map<number, string> = new Map();
    public isSquareCut: boolean = false;
    public isTondActive: boolean = false;
    public roundTimeRemaining: number = 420; // 7 minutes in seconds 
}
To prevent the AI from immediately losing track of players when they slide past, the blackboard holds the player's last-seen position for exactly $1.0\text{ second}$ after losing direct line-of-sight. This brief memory window prevents erratic AI behavior and allows NPCs to transition smoothly into search patterns.The Utility AI Decision EngineThe AI evaluates its options by calculating utility scores for potential actions. The action with the highest score is selected and passed to the Finite State Machine (FSM) to execute.A decision’s utility $U$ is calculated as the product of its individual considerations, normalized to a $[0.0, 1.0]$ range :$$U = \prod_{i=1}^{n} C_i^{w_i}$$where $w_i$ represents the priority weight assigned to each consideration.Gaussian Block Utility (For Trench Defenders)To decide when and how quickly to slide laterally to block an oncoming player, the AI evaluates the assailant's longitudinal distance ($D_z$) and lateral alignment ($D_x$) using a Gaussian distribution :$$C_{\text{distance}} = e^{-\left(\frac{D_z}{\sigma}\right)^2}$$$$C_{\text{alignment}} = 1.0 - \frac{|X_{\text{defender}} - X_{\text{assailant}}|}{23.08\text{ ft}}$$When an assailant approaches a defender's lane ($D_z \to 0$), the utility score spikes, driving the defender to slide rapidly toward the player's lateral coordinate to block their path.Sigmoidal Tag UtilityTo prevent the AI from lunging prematurely—which could result in a foul—the utility of attempting a tag is modeled using a sigmoid curve based on the distance ($d$) to the target :$$C_{\text{tag\_lunge}} = \frac{1}{1 + e^{k(d - d_0)}}$$where $d_0$ is the defender's maximum physical reach ($1.3\text{ m}$), $k$ represents the curve's drop-off rate, and $d$ is the real-time distance from the perception blackboard. If the player is out of reach, the utility drops to zero, preventing the AI from executing a useless lunge.Grid Pathfinding and Shadowcasting Line-of-SightTo navigate the court intelligently, the AI uses a 2D grid representation of the playing chambers. When direct line-of-sight is blocked by other players or spatial boundaries, the AI uses shadowcasting to calculate visible zones and find pathing exits.TypeScriptexport class AIGridPathfinder {
    private gridWidth: number = 30; // Coordinates mapped to 1-foot grid cells
    private gridLength: number = 110;
    private obstacleGrid: boolean =; // Tracks player positions as obstacles

    // Use A* pathfinding to navigate toward the target or its last known position
    public findOptimalPath(start: BABYLON.Vector3, target: BABYLON.Vector3): BABYLON.Vector3 {
        const startCell = this.coordinateToGrid(start);
        const targetCell = this.coordinateToGrid(target);

        // If direct sight is lost, identify unvisited exits to intercept the player
        if (!this.hasDirectLineOfSight(start, target)) {
            const alternativeIntercept = this.findUnvisitedExitCell(startCell);
            return this.executeAStar(startCell, alternativeIntercept);
        }

        return this.executeAStar(startCell, targetCell);
    }

    private hasDirectLineOfSight(start: BABYLON.Vector3, target: BABYLON.Vector3): boolean {
        // Run grid-based raycasting to check for blocking defenders
        return true; 
    }

    private findUnvisitedExitCell(currentCell: {x: number, z: number}): {x: number, z: number} {
        // Identify unvisited grid exits that the player could use to escape 
        return { x: 15, z: currentCell.z + 11 };
    }

    private executeAStar(start: {x: number, z: number}, end: {x: number, z: number}): BABYLON.Vector3 {
        // Return calculated path nodes
        return;
    }

    private coordinateToGrid(pos: BABYLON.Vector3): {x: number, z: number} {
        return {
            x: Math.floor(pos.x + 14.54),
            z: Math.floor(pos.z)
        };
    }
}
Simulating Human-Like Reaction Time and Physical FatigueTo make the AI feel natural and fair to play against, the engine introduces human-like reaction latencies and physical fatigue limits.Simple Reactions ($0.20\text{ s}$): Delays basic tasks, such as starting a slide when a player enters the defender's field of view.Choice Reactions ($0.38\text{ s}$ to $0.40\text{ s}$): Delays complex decisions, such as deciding whether to coordinate a Kondi trap, execute a lunge, or turn around during a "Tond" call.Fatigue Simulation: As the 7-minute inning progresses, the AI's physical capabilities gradually decline. This is modeled by scaling the reaction delay based on active playtime:$$\tau_{\text{delay}} = \tau_{\text{base}} + \Delta_{\text{attention\_lapse}} + \left(\frac{t_{\text{elapsed}}}{T_{\text{inning}}}\right) \times \gamma$$where $\tau_{\text{base}}$ is the starting reaction time, $t_{\text{elapsed}}$ is the active inning time, $T_{\text{inning}}$ is the total inning duration ($420\text{ s}$), and $\gamma$ is a fatigue modifier ($0.15\text{ s}$). This simulation makes defenders slightly slower and more prone to missing tight tags toward the end of a round, giving players a realistic window to exploit their exhaustion.Audiovisual Heritage Integration and Environmental AssetsA primary goal of the digital transition is to preserve and celebrate the rich cultural heritage of rural Sindh.+---------------------------------------------------------------------------------+
|                               WEBGL/WEBGPU SHADERS                              |
+---------------------------------------------------------------------------------+
                                         |
                     +-------------------+-------------------+
                     |                                       |
                     v                                       v
+------------------------------------------+ +------------------------------------+
|            BIPURI / DOPASSI SHADER       | |          ENVIRONMENT MATERIALS     |
| - Custom two-sided render pipeline       | | - Sandy clay soil court floor    |
| - Mimics hand-block indigo & crimson dye | | - Red clay pots (water coolers)  |
| - Star and geometric block textures       | | - Traditional rilli quilt details |
+------------------------------------------+ +------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                             SPATIAL MUSIC MANAGER                               |
|   - Dynamically balances tracks: Yaktaro, Tambura, and Dholak                   |
|   - Modulates beats based on real-time game tension variables                   |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                             INTEGRATED AUDIO EXPERIENCE                         |
|   - Interactive crowd cheers change dynamically with plays                     |
|   - Distant devotional vocals create an authentic Sufi festival atmosphere      |
+---------------------------------------------------------------------------------+
WebGPU Textures and ShadersThe players' clothing is textured to represent traditional Ajrak fabrics, featuring hand-blocked geometric designs and stars printed using natural indigo and madder red dyes.The game uses a custom two-sided shader to recreate Bipuri (or Dopassi) printing, where the pattern is printed identically on both sides of the fabric:High-level shader languagestruct VertexOutput {
    @builtin(position) position : vec4<f32>,
    @location(0) uv : vec2<f32>,
    @location(1) normal : vec3<f32>,
    @location(2) viewDir : vec3<f32>
};

@group(0) @binding(0) var indigoTexture : texture_2d<f32>;
@group(0) @binding(1) var crimsonTexture : texture_2d<f32>;
@group(0) @binding(2) var textureSampler : sampler;

@fragment
fn fragmentMain(input : VertexOutput, @builtin(front_facing) isFrontFacing : bool) -> @location(0) vec4<f32> {
    // Sample the geometric block pattern
    var patternTex = textureSample(indigoTexture, textureSampler, input.uv);
    var dyeTex = textureSample(crimsonTexture, textureSampler, input.uv);

    // Combine textures using traditional color schemes
    var finalColor : vec4<f32> = mix(dyeTex, patternTex, patternTex.a);

    // Apply lighting based on the active side of the mesh, simulating Bipuri fabric
    if (!isFrontFacing) {
        finalColor = finalColor * 0.92; // Slightly dim the back face for depth
    }

    return finalColor;
}
The game world is designed to reflect a traditional Sindhi setting, featuring dusty clay court floors, decorative rilli patchwork designs, and clay water pots placed along the boundary lines.Dynamic Spatial AudioThe auditory landscape of Wanjh Wati is brought to life using Babylon.js's spatial audio system, creating an immersive, multi-layered soundscape.Traditional Instrumentation: The soundtrack features traditional instruments such as the yaktaro, tambura, and dholak.Dynamic Tempo Matching: The speed of the drumbeats is directly tied to the match's tension, accelerating as an assailant approaches the final trench or when a Kondi trap is formed.Environmental Ambient Sounds: The background features spatialized sounds of wind blowing across the Indus, localized clapping, and chanting voices to capture the energetic atmosphere of a live tournament.Technical Specifications and Integration RoadmapTo launch Wanjh Wati successfully in modern web browsers, the development should follow a structured, multi-phase roadmap.+---------------------------------------------------------------------------------+
|                                PHASE 1: CORE SYSTEMS                            |
| - Implement the 1D trench movement and boundary constraints                     |
| - Set up the 2D pathfinding grid and coordinate mapping                         |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                              PHASE 2: AI COGNITION                              |
| - Build the hybrid Utility AI and FSM state controllers                         |
| - Integrate perception caching and human-like reaction latencies                |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                              PHASE 3: HERITAGE LAYER                            |
| - Apply custom WebGPU shaders for Ajrak fabric textures                         |
| - Configure adaptive spatial audio using traditional instruments                |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                             PHASE 4: NETWORK MULTIPLAYER                        |
| - Integrate server-side physics validation to prevent cheating                  |
| - Build lobby matchmaking and synchronized Pugan Pugayee start phases           |
+---------------------------------------------------------------------------------+
Core Architecture RecommendationsTo ensure optimal performance and long-term stability, the system should adhere to three core architectural principles:Strict Code and Rendering Separation: Keep game rules, state logic, and player boundary checks entirely separate from visual rendering scripts. This decoupling ensures a clean path to adding networked multiplayer in future updates.Fixed Physics and Variable Rendering: Run physics calculations at a reliable, fixed step (e.g., $60\text{ Hz}$) while allowing rendering frames to fluctuate dynamically. This separation ensures that high-speed tag detection remains highly accurate, even on lower-end devices with dropping frame rates.Immersive Preservation: Make cultural authenticity a core part of the gameplay experience. Seamlessly weave traditional Sindhi art, adaptive music, and historic rules into the game, creating an engaging experience that preserves the rich heritage of the region.