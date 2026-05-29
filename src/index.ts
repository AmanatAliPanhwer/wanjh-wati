import * as BABYLON from '@babylonjs/core';
import { CourtGenerator } from './CourtGenerator';
import { 
    getChamberIndex, 
    getClosestTrench, 
    METERS_TO_FEET, 
    COURT_CONFIG 
} from './CourtDimensions';
import { 
    WanjhWatiPhysicsManager, 
    IPlayerPhysicsController, 
    LeadDefenderPhysicsController, 
    DefenderPhysicsController, 
    AssailantPhysicsController 
} from './PlayerPhysicsControllers';

class WanjhWatiApp {
    private canvas: HTMLCanvasElement;
    private engine: BABYLON.Engine;
    private scene: BABYLON.Scene;
    private camera!: BABYLON.ArcRotateCamera;
    private courtGenerator!: CourtGenerator;

    // Physics state tracking
    private physicsManager!: WanjhWatiPhysicsManager;
    private players: Map<string, IPlayerPhysicsController> = new Map();
    private activeControlledPlayer: IPlayerPhysicsController | null = null;
    private inputMap: { [key: string]: boolean } = {};

    // Game state tracking
    private gameTimeRemaining: number = 420; // 7 minutes in seconds
    private timerInterval: any = null;

    constructor() {
        this.canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
        
        // Initialize Babylon engine with deterministic lockstep for 60Hz physics alignment
        this.engine = new BABYLON.Engine(this.canvas, true, {
            preserveDrawingBuffer: true,
            stencil: true,
            deterministicLockstep: true,
            lockstepMaxSteps: 4
        });

        // Create the scene
        this.scene = new BABYLON.Scene(this.engine);
        this.scene.clearColor = new BABYLON.Color4(0.08, 0.08, 0.12, 1.0); // Match UI background color

        // Asynchronously bootstrap the scene systems
        this.boot();
    }

    /**
     * Bootstraps the application systems asynchronously (for Havok loading)
     */
    private async boot(): Promise<void> {
        this.setupCamera();
        this.setupLights();
        this.setupEnvironment();

        // 1. Load Havok Physics engine and setup 60 Hz loops
        this.physicsManager = await WanjhWatiPhysicsManager.Create(this.scene, this.engine);

        // 2. Instantiate player physics bodies and link to visual meshes
        this.setupPhysicsPlayers();

        // 3. Register user inputs, telemetry, and camera/HUD actions
        this.setupEvents();
        this.startTimer();

        // Run render loop
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        // Handle browser resize
        window.addEventListener("resize", () => {
            this.engine.resize();
        });
    }

    /**
     * Initializes the ArcRotateCamera positioned to overlook the entire playing field
     * without clipping past the 10-foot overrun boundary zone.
     */
    private setupCamera(): void {
        const courtCenterZ = COURT_CONFIG.lengthM / 2;
        
        // Position camera looking down-court (+Z direction) from the front
        this.camera = new BABYLON.ArcRotateCamera(
            "mainCamera",
            -Math.PI / 2,                  // Rotation around Y (face down-court)
            Math.PI / 3.8,                 // Pitch angle (looking downward)
            30,                            // Distance from target
            new BABYLON.Vector3(0, 0, courtCenterZ), // Look at court center
            this.scene
        );

        this.camera.attachControl(this.canvas, true);
        
        // Clamp camera coordinates so it cannot zoom too close or clip below ground level
        this.camera.lowerRadiusLimit = 5;
        this.camera.upperRadiusLimit = 48;
        this.camera.lowerBetaLimit = 0.05;
        this.camera.upperBetaLimit = (Math.PI / 2) - 0.05; // Prevent going below ground plane
    }

    /**
     * Creates ambient and directional lighting to simulate a traditional
     * Sindhi moonlit night tournament atmosphere (warm golden spotlight over cool indigo night sky).
     */
    private setupLights(): void {
        // 1. Cool Indigo Ambient Sky light
        const skyLight = new BABYLON.HemisphericLight(
            "skyLight",
            new BABYLON.Vector3(0, 1, 0),
            this.scene
        );
        skyLight.diffuse = new BABYLON.Color3(0.2, 0.25, 0.4);   // Sky color
        skyLight.groundColor = new BABYLON.Color3(0.08, 0.05, 0.03); // Warm ground bounce
        skyLight.intensity = 0.65;

        // 2. Warm Golden Directional Moonlight
        const moonlight = new BABYLON.DirectionalLight(
            "moonlight",
            new BABYLON.Vector3(1, -2, 1.2), // Angles down-left along the court
            this.scene
        );
        moonlight.diffuse = new BABYLON.Color3(0.98, 0.88, 0.72); // Golden tint
        moonlight.specular = new BABYLON.Color3(0.3, 0.25, 0.2);
        moonlight.intensity = 0.85;

        // Configure shadows
        const shadowGenerator = new BABYLON.ShadowGenerator(1024, moonlight);
        shadowGenerator.useBlurExponentialShadowMap = true;
        shadowGenerator.blurKernel = 32;
    }

    /**
     * Initializes the CourtGenerator to programmatically build the 3D assets
     */
    private setupEnvironment(): void {
        this.courtGenerator = new CourtGenerator(this.scene);
    }

    /**
     * Extracts debug capsule meshes from the generator and maps them to physics controllers
     */
    private setupPhysicsPlayers(): void {
        const surrMesh = this.scene.getMeshByName("capsule_surr_lead_mesh") as BABYLON.Mesh;
        const pati3Mesh = this.scene.getMeshByName("capsule_pati_3_mesh") as BABYLON.Mesh;
        const pati6Mesh = this.scene.getMeshByName("capsule_pati_6_mesh") as BABYLON.Mesh;
        const assailantMesh = this.scene.getMeshByName("capsule_assailant_1_mesh") as BABYLON.Mesh;

        if (surrMesh && pati3Mesh && pati6Mesh && assailantMesh) {
            // Instantiate controllers
            const surr = new LeadDefenderPhysicsController(surrMesh, this.scene);
            const pati3 = new DefenderPhysicsController(pati3Mesh, 3, this.scene);
            const pati6 = new DefenderPhysicsController(pati6Mesh, 6, this.scene);
            const assailant = new AssailantPhysicsController(assailantMesh, this.scene);

            // Register in manager for the 60 Hz physics loops
            this.physicsManager.registerController(surr);
            this.physicsManager.registerController(pati3);
            this.physicsManager.registerController(pati6);
            this.physicsManager.registerController(assailant);

            // Store in mapping
            this.players.set("surr", surr);
            this.players.set("pati3", pati3);
            this.players.set("pati6", pati6);
            this.players.set("assailant", assailant);

            // Set Surr as the default active player
            this.activeControlledPlayer = surr;
            this.camera.setTarget(surrMesh);
        } else {
            console.error("WanjhWatiApp: Failed to resolve capsule meshes from the court generator!");
        }
    }

    /**
     * Sets up mouse input, raycasting for telemetry, keyboard triggers, and dashboard toggle controls
     */
    private setupEvents(): void {
        // 1. Mouse/Touch raycasting for real-time logical coordinates
        this.scene.onPointerMove = () => {
            const pickResult = this.scene.pick(
                this.scene.pointerX,
                this.scene.pointerY,
                (mesh) => mesh === this.courtGenerator.courtFloorMesh
            );

            const metricElement = document.getElementById("cursor-metric");
            const imperialElement = document.getElementById("cursor-imperial");
            const chamberElement = document.getElementById("active-chamber");
            const trenchElement = document.getElementById("closest-trench");

            if (pickResult && pickResult.hit && pickResult.pickedPoint) {
                const pt = pickResult.pickedPoint;
                
                // Read coordinates in meters
                const xM = pt.x;
                const zM = pt.z;

                // Convert to feet
                const xFt = xM * METERS_TO_FEET;
                const zFt = zM * METERS_TO_FEET;

                // Update Coordinates UI
                if (metricElement) {
                    metricElement.innerText = `X: ${xM.toFixed(2)}m, Z: ${zM.toFixed(2)}m`;
                }
                if (imperialElement) {
                    imperialElement.innerText = `X: ${xFt.toFixed(2)}ft, Z: ${zFt.toFixed(2)}ft`;
                }

                // Identify Active Chamber
                const chamber = getChamberIndex(zM);
                if (chamberElement) {
                    if (chamber !== null) {
                        chamberElement.innerText = `Chamber ${chamber}`;
                        chamberElement.className = "tel-value highlight";
                    } else {
                        chamberElement.innerText = "Trench / Out of bounds";
                        chamberElement.className = "tel-value";
                    }
                }

                // Identify Closest Trench
                const trenchInfo = getClosestTrench(zM);
                if (trenchElement) {
                    trenchElement.innerText = `${trenchInfo.name} (${(trenchInfo.distanceM * METERS_TO_FEET).toFixed(1)} ft away)`;
                }
            } else {
                // Clear displays when not hovering court floor
                if (metricElement) metricElement.innerText = "X: --, Z: --";
                if (imperialElement) imperialElement.innerText = "X: --, Z: --";
                if (chamberElement) {
                    chamberElement.innerText = "None";
                    chamberElement.className = "tel-value";
                }
                if (trenchElement) trenchElement.innerText = "None";
            }
        };

        // 2. Keyboard Input map listeners for active player velocity injection
        this.inputMap = {};
        this.scene.onKeyboardObservable.add((kbInfo) => {
            switch (kbInfo.type) {
                case BABYLON.KeyboardEventTypes.KEYDOWN:
                    this.inputMap[kbInfo.event.key.toLowerCase()] = true;
                    break;
                case BABYLON.KeyboardEventTypes.KEYUP:
                    this.inputMap[kbInfo.event.key.toLowerCase()] = false;
                    break;
            }
        });

        // 3. Register velocity injector into the pre-step render observable
        const speed = 6.0; // Movement velocity: 6 m/s
        this.scene.onBeforeRenderObservable.add(() => {
            if (this.activeControlledPlayer) {
                let vx = 0;
                let vz = 0;

                if (this.inputMap["w"] || this.inputMap["arrowup"]) {
                    vz = speed;
                }
                if (this.inputMap["s"] || this.inputMap["arrowdown"]) {
                    vz = -speed;
                }
                if (this.inputMap["a"] || this.inputMap["arrowleft"]) {
                    vx = -speed;
                }
                if (this.inputMap["d"] || this.inputMap["arrowright"]) {
                    vx = speed;
                }

                // Diagonal velocity normalization
                if (vx !== 0 && vz !== 0) {
                    const factor = 1 / Math.sqrt(2);
                    vx *= factor;
                    vz *= factor;
                }

                this.activeControlledPlayer.applyVelocity(vx, vz);
            }
        });

        // 4. Wire up UI Overlays checkboxes
        const setupCheckbox = (id: string, callback: (checked: boolean) => void): void => {
            const checkbox = document.getElementById(id) as HTMLInputElement;
            if (checkbox) {
                checkbox.addEventListener("change", (e) => {
                    const target = e.target as HTMLInputElement;
                    callback(target.checked);
                });
            }
        };

        setupCheckbox("toggle-grid", (checked) => this.courtGenerator.toggleGridOverlay(checked));
        setupCheckbox("toggle-buffer", (checked) => this.courtGenerator.toggleBufferOverlay(checked));
        setupCheckbox("toggle-limits", (checked) => this.courtGenerator.toggleLimitsOverlay(checked));
        setupCheckbox("toggle-debug-capsules", (checked) => this.courtGenerator.toggleDebugCapsules(checked));

        // 5. Wire up Viewport Camera selector buttons
        const btnOrbit = document.getElementById("btn-cam-orbit");
        const btnCameraSurr = document.getElementById("btn-cam-surr");
        const btnTop = document.getElementById("btn-cam-top");
        const camButtons = [btnOrbit, btnCameraSurr, btnTop];

        const setCameraActiveButton = (activeBtn: HTMLElement | null): void => {
            camButtons.forEach(btn => {
                if (btn) btn.classList.remove("active");
            });
            if (activeBtn) activeBtn.classList.add("active");
        };

        if (btnOrbit) {
            btnOrbit.addEventListener("click", () => {
                setCameraActiveButton(btnOrbit);
                // Target active player or court center
                const target = this.activeControlledPlayer ? this.activeControlledPlayer.mesh.position : new BABYLON.Vector3(0, 0, COURT_CONFIG.lengthM / 2);
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimTarget", this.camera, "target", 60, 20,
                    this.camera.target, target.clone(),
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimAlpha", this.camera, "alpha", 60, 20,
                    this.camera.alpha, -Math.PI / 2,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimBeta", this.camera, "beta", 60, 20,
                    this.camera.beta, Math.PI / 3.8,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimRadius", this.camera, "radius", 60, 20,
                    this.camera.radius, 30,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
            });
        }

        if (btnCameraSurr) {
            btnCameraSurr.addEventListener("click", () => {
                setCameraActiveButton(btnCameraSurr);
                // Camera at eye-level looking down the track from the start
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimTarget", this.camera, "target", 60, 20,
                    this.camera.target, new BABYLON.Vector3(0, 0.8, 5.54),
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimAlpha", this.camera, "alpha", 60, 20,
                    this.camera.alpha, -Math.PI / 2,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimBeta", this.camera, "beta", 60, 20,
                    this.camera.beta, Math.PI / 2.1,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimRadius", this.camera, "radius", 60, 20,
                    this.camera.radius, 8,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
            });
        }

        if (btnTop) {
            btnTop.addEventListener("click", () => {
                setCameraActiveButton(btnTop);
                // Directly overhead looking down
                const target = this.activeControlledPlayer ? this.activeControlledPlayer.mesh.position : new BABYLON.Vector3(0, 0, COURT_CONFIG.lengthM / 2);
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimTarget", this.camera, "target", 60, 20,
                    this.camera.target, new BABYLON.Vector3(target.x, 0, target.z),
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimAlpha", this.camera, "alpha", 60, 20,
                    this.camera.alpha, -Math.PI / 2,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimBeta", this.camera, "beta", 60, 20,
                    this.camera.beta, 0.01,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
                BABYLON.Animation.CreateAndStartAnimation(
                    "camAnimRadius", this.camera, "radius", 60, 20,
                    this.camera.radius, 40,
                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
                );
            });
        }

        // 6. Wire up Player keyboard control switching buttons
        const btnCtrlSurr = document.getElementById("btn-ctrl-surr");
        const btnCtrlPati3 = document.getElementById("btn-ctrl-pati3");
        const btnCtrlPati6 = document.getElementById("btn-ctrl-pati6");
        const btnCtrlAssailant = document.getElementById("btn-ctrl-assailant");
        const ctrlButtons = [btnCtrlSurr, btnCtrlPati3, btnCtrlPati6, btnCtrlAssailant];

        const setControlledPlayer = (key: string, activeBtn: HTMLElement | null): void => {
            const player = this.players.get(key);
            if (player) {
                // Reset velocity of the previous character
                if (this.activeControlledPlayer) {
                    this.activeControlledPlayer.applyVelocity(0, 0);
                }
                this.activeControlledPlayer = player;

                ctrlButtons.forEach(btn => {
                    if (btn) btn.classList.remove("active");
                });
                if (activeBtn) activeBtn.classList.add("active");

                // Focus camera on the active player
                this.camera.setTarget(player.mesh);
            }
        };

        if (btnCtrlSurr) {
            btnCtrlSurr.addEventListener("click", () => setControlledPlayer("surr", btnCtrlSurr));
        }
        if (btnCtrlPati3) {
            btnCtrlPati3.addEventListener("click", () => setControlledPlayer("pati3", btnCtrlPati3));
        }
        if (btnCtrlPati6) {
            btnCtrlPati6.addEventListener("click", () => setControlledPlayer("pati6", btnCtrlPati6));
        }
        if (btnCtrlAssailant) {
            btnCtrlAssailant.addEventListener("click", () => setControlledPlayer("assailant", btnCtrlAssailant));
        }
    }

    /**
     * Spawns the countdown timer simulating the 7-minute active gameplay window (420 seconds)
     */
    private startTimer(): void {
        const timerVal = document.getElementById("game-timer");
        const timerFill = document.getElementById("timer-fill");
        const phaseLabel = document.getElementById("game-phase");
        const scoreLabel = document.getElementById("game-score");

        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }

        this.gameTimeRemaining = 420;

        this.timerInterval = setInterval(() => {
            this.gameTimeRemaining--;

            if (this.gameTimeRemaining <= 0) {
                clearInterval(this.timerInterval);
                if (timerVal) timerVal.innerText = "00:00";
                if (timerFill) timerFill.style.width = "0%";
                if (phaseLabel) phaseLabel.innerText = "Inning Concluded";
                return;
            }

            // Calculate display minutes/seconds
            const mins = Math.floor(this.gameTimeRemaining / 60);
            const secs = this.gameTimeRemaining % 60;
            const displayTime = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

            if (timerVal) {
                timerVal.innerText = displayTime;
            }

            // Update Progress bar width
            const pct = (this.gameTimeRemaining / 420) * 100;
            if (timerFill) {
                timerFill.style.width = `${pct}%`;
            }

            // Dynamic rule state transition simulations for validation
            const elapsed = 420 - this.gameTimeRemaining;
            if (phaseLabel && scoreLabel) {
                if (elapsed < 10) {
                    phaseLabel.innerText = "Inning Commencement";
                } else if (elapsed >= 10 && elapsed < 120) {
                    phaseLabel.innerText = "First Batch Entry (4 Assailants)";
                } else if (elapsed >= 120 && elapsed < 240) {
                    phaseLabel.innerText = "Second Batch Entry (4 Assailants)";
                } else if (elapsed >= 240 && elapsed < 360) {
                    phaseLabel.innerText = "Trailer Active (Trench 5)";
                    scoreLabel.innerText = "1"; // Show 1 point awarded
                } else {
                    phaseLabel.innerText = "Tond Triggered (Defenders Flip)";
                    scoreLabel.innerText = "18 (Lona Achieved!)";
                    scoreLabel.style.color = "hsl(150, 80%, 65%)";
                }
            }
        }, 1000);
    }
}

// Instantiate the application once DOM is loaded
window.addEventListener("DOMContentLoaded", () => {
    new WanjhWatiApp();
});
