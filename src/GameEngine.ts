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

// --- Public telemetry types for the React HUD ---

export interface CursorTelemetry {
    xM: number;
    zM: number;
    xFt: number;
    zFt: number;
    chamberLabel: string;
    isInChamber: boolean;
    trenchLabel: string;
}

export interface GameState {
    phase: string;
    score: string;
    scoreColor: string;
    timeRemaining: number;
    timerDisplay: string;
    timerPercent: number;
}

export type PlayerKey = 'surr' | 'pati3' | 'pati6' | 'assailant';

/**
 * GameEngine encapsulates the full Babylon.js lifecycle, physics management,
 * player controllers, and telemetry broadcasting — fully decoupled from DOM.
 *
 * React components subscribe to telemetry via callbacks.
 */
export class GameEngine {
    private canvas: HTMLCanvasElement;
    private engine: BABYLON.Engine;
    private scene: BABYLON.Scene;
    private camera!: BABYLON.ArcRotateCamera;
    private courtGenerator!: CourtGenerator;

    // Physics
    private physicsManager!: WanjhWatiPhysicsManager;
    private players: Map<string, IPlayerPhysicsController> = new Map();
    private activePlayerKey: PlayerKey = 'surr';
    private inputMap: { [key: string]: boolean } = {};

    // Game state
    private gameTimeRemaining: number = 420;
    private timerInterval: ReturnType<typeof setInterval> | null = null;

    // Callbacks for React state sync
    private onCursorTelemetry: ((t: CursorTelemetry) => void) | null = null;
    private onGameStateChange: ((s: GameState) => void) | null = null;

    // Track readiness
    private _ready: boolean = false;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;

        this.engine = new BABYLON.Engine(this.canvas, true, {
            preserveDrawingBuffer: true,
            stencil: true,
            deterministicLockstep: true,
            lockstepMaxSteps: 4
        });

        this.scene = new BABYLON.Scene(this.engine);
        this.scene.clearColor = new BABYLON.Color4(0.08, 0.08, 0.12, 1.0);
    }

    // ------------------------------------------------------------------
    // Initialization
    // ------------------------------------------------------------------

    async initialize(): Promise<void> {
        this.setupCamera();
        this.setupLights();
        this.setupEnvironment();

        this.physicsManager = await WanjhWatiPhysicsManager.Create(this.scene, this.engine);
        this.setupPhysicsPlayers();
        this.setupInputListeners();
        this.startTimer();

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        window.addEventListener('resize', () => {
            this.engine.resize();
        });

        this._ready = true;
    }

    get ready(): boolean {
        return this._ready;
    }

    dispose(): void {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.engine.stopRenderLoop();
        this.scene.dispose();
        this.engine.dispose();
    }

    // ------------------------------------------------------------------
    // React callbacks
    // ------------------------------------------------------------------

    setCursorTelemetryCallback(cb: (t: CursorTelemetry) => void): void {
        this.onCursorTelemetry = cb;
    }

    setGameStateCallback(cb: (s: GameState) => void): void {
        this.onGameStateChange = cb;
    }

    // ------------------------------------------------------------------
    // Player control (called from React UI)
    // ------------------------------------------------------------------

    setActivePlayer(key: PlayerKey): void {
        const current = this.players.get(this.activePlayerKey);
        if (current) current.applyVelocity(0, 0);

        this.activePlayerKey = key;

        const next = this.players.get(key);
        if (next) {
            this.camera.setTarget(next.mesh);
        }
    }

    getActivePlayerKey(): PlayerKey {
        return this.activePlayerKey;
    }

    // ------------------------------------------------------------------
    // Overlay toggles (called from React UI)
    // ------------------------------------------------------------------

    toggleGridOverlay(visible: boolean): void {
        this.courtGenerator.toggleGridOverlay(visible);
    }

    toggleBufferOverlay(visible: boolean): void {
        this.courtGenerator.toggleBufferOverlay(visible);
    }

    toggleLimitsOverlay(visible: boolean): void {
        this.courtGenerator.toggleLimitsOverlay(visible);
    }

    toggleDebugCapsules(visible: boolean): void {
        this.courtGenerator.toggleDebugCapsules(visible);
    }

    // ------------------------------------------------------------------
    // Camera presets (called from React UI)
    // ------------------------------------------------------------------

    setCameraOrbit(): void {
        const target = this.getActivePlayerMesh()?.position ?? new BABYLON.Vector3(0, 0, COURT_CONFIG.lengthM / 2);
        this.animateCamera(target.clone(), -Math.PI / 2, Math.PI / 3.8, 30);
    }

    setCameraSurrTrack(): void {
        this.animateCamera(new BABYLON.Vector3(0, 0.8, 5.54), -Math.PI / 2, Math.PI / 2.1, 8);
    }

    setCameraTopDown(): void {
        const target = this.getActivePlayerMesh()?.position ?? new BABYLON.Vector3(0, 0, COURT_CONFIG.lengthM / 2);
        this.animateCamera(new BABYLON.Vector3(target.x, 0, target.z), -Math.PI / 2, 0.01, 40);
    }

    // ------------------------------------------------------------------
    // Private: Camera
    // ------------------------------------------------------------------

    private setupCamera(): void {
        const courtCenterZ = COURT_CONFIG.lengthM / 2;

        this.camera = new BABYLON.ArcRotateCamera(
            'mainCamera',
            -Math.PI / 2,
            Math.PI / 3.8,
            30,
            new BABYLON.Vector3(0, 0, courtCenterZ),
            this.scene
        );

        this.camera.attachControl(this.canvas, true);
        this.camera.lowerRadiusLimit = 5;
        this.camera.upperRadiusLimit = 48;
        this.camera.lowerBetaLimit = 0.05;
        this.camera.upperBetaLimit = (Math.PI / 2) - 0.05;
    }

    private animateCamera(target: BABYLON.Vector3, alpha: number, beta: number, radius: number): void {
        const fps = 60;
        const frames = 20;
        const mode = BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT;

        BABYLON.Animation.CreateAndStartAnimation('camT', this.camera, 'target', fps, frames, this.camera.target, target, mode);
        BABYLON.Animation.CreateAndStartAnimation('camA', this.camera, 'alpha', fps, frames, this.camera.alpha, alpha, mode);
        BABYLON.Animation.CreateAndStartAnimation('camB', this.camera, 'beta', fps, frames, this.camera.beta, beta, mode);
        BABYLON.Animation.CreateAndStartAnimation('camR', this.camera, 'radius', fps, frames, this.camera.radius, radius, mode);
    }

    // ------------------------------------------------------------------
    // Private: Lights
    // ------------------------------------------------------------------

    private setupLights(): void {
        const skyLight = new BABYLON.HemisphericLight('skyLight', new BABYLON.Vector3(0, 1, 0), this.scene);
        skyLight.diffuse = new BABYLON.Color3(0.2, 0.25, 0.4);
        skyLight.groundColor = new BABYLON.Color3(0.08, 0.05, 0.03);
        skyLight.intensity = 0.65;

        const moonlight = new BABYLON.DirectionalLight('moonlight', new BABYLON.Vector3(1, -2, 1.2), this.scene);
        moonlight.diffuse = new BABYLON.Color3(0.98, 0.88, 0.72);
        moonlight.specular = new BABYLON.Color3(0.3, 0.25, 0.2);
        moonlight.intensity = 0.85;

        const shadowGenerator = new BABYLON.ShadowGenerator(1024, moonlight);
        shadowGenerator.useBlurExponentialShadowMap = true;
        shadowGenerator.blurKernel = 32;
    }

    // ------------------------------------------------------------------
    // Private: Environment
    // ------------------------------------------------------------------

    private setupEnvironment(): void {
        this.courtGenerator = new CourtGenerator(this.scene);
    }

    // ------------------------------------------------------------------
    // Private: Physics players
    // ------------------------------------------------------------------

    private setupPhysicsPlayers(): void {
        const surrMesh = this.scene.getMeshByName('capsule_surr_lead_mesh') as BABYLON.Mesh;
        const pati3Mesh = this.scene.getMeshByName('capsule_pati_3_mesh') as BABYLON.Mesh;
        const pati6Mesh = this.scene.getMeshByName('capsule_pati_6_mesh') as BABYLON.Mesh;
        const assailantMesh = this.scene.getMeshByName('capsule_assailant_1_mesh') as BABYLON.Mesh;

        if (surrMesh && pati3Mesh && pati6Mesh && assailantMesh) {
            const surr = new LeadDefenderPhysicsController(surrMesh, this.scene);
            const pati3 = new DefenderPhysicsController(pati3Mesh, 3, this.scene);
            const pati6 = new DefenderPhysicsController(pati6Mesh, 6, this.scene);
            const assailant = new AssailantPhysicsController(assailantMesh, this.scene);

            this.physicsManager.registerController(surr);
            this.physicsManager.registerController(pati3);
            this.physicsManager.registerController(pati6);
            this.physicsManager.registerController(assailant);

            this.players.set('surr', surr);
            this.players.set('pati3', pati3);
            this.players.set('pati6', pati6);
            this.players.set('assailant', assailant);

            this.camera.setTarget(surrMesh);
        } else {
            console.error('GameEngine: Failed to resolve capsule meshes from the court generator!');
        }
    }

    // ------------------------------------------------------------------
    // Private: Input and telemetry
    // ------------------------------------------------------------------

    private setupInputListeners(): void {
        // 1. Mouse raycasting for telemetry
        this.scene.onPointerMove = () => {
            const pickResult = this.scene.pick(
                this.scene.pointerX,
                this.scene.pointerY,
                (mesh) => mesh === this.courtGenerator.courtFloorMesh
            );

            if (pickResult && pickResult.hit && pickResult.pickedPoint) {
                const pt = pickResult.pickedPoint;
                const xM = pt.x;
                const zM = pt.z;
                const xFt = xM * METERS_TO_FEET;
                const zFt = zM * METERS_TO_FEET;

                const chamber = getChamberIndex(zM);
                const trenchInfo = getClosestTrench(zM);

                this.onCursorTelemetry?.({
                    xM, zM, xFt, zFt,
                    chamberLabel: chamber !== null ? `Chamber ${chamber}` : 'Trench / Out of bounds',
                    isInChamber: chamber !== null,
                    trenchLabel: `${trenchInfo.name} (${(trenchInfo.distanceM * METERS_TO_FEET).toFixed(1)} ft away)`
                });
            } else {
                this.onCursorTelemetry?.({
                    xM: NaN, zM: NaN, xFt: NaN, zFt: NaN,
                    chamberLabel: 'None',
                    isInChamber: false,
                    trenchLabel: 'None'
                });
            }
        };

        // 2. Keyboard input map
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

        // 3. Velocity injector in render observable
        const speed = 6.0;
        this.scene.onBeforeRenderObservable.add(() => {
            const activePlayer = this.players.get(this.activePlayerKey);
            if (activePlayer) {
                let vx = 0;
                let vz = 0;

                if (this.inputMap['w'] || this.inputMap['arrowup']) vz = speed;
                if (this.inputMap['s'] || this.inputMap['arrowdown']) vz = -speed;
                if (this.inputMap['a'] || this.inputMap['arrowleft']) vx = -speed;
                if (this.inputMap['d'] || this.inputMap['arrowright']) vx = speed;

                if (vx !== 0 && vz !== 0) {
                    const factor = 1 / Math.sqrt(2);
                    vx *= factor;
                    vz *= factor;
                }

                activePlayer.applyVelocity(vx, vz);
            }
        });
    }

    // ------------------------------------------------------------------
    // Private: Timer and game state
    // ------------------------------------------------------------------

    private startTimer(): void {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.gameTimeRemaining = 420;

        this.broadcastGameState();

        this.timerInterval = setInterval(() => {
            this.gameTimeRemaining--;

            if (this.gameTimeRemaining <= 0) {
                clearInterval(this.timerInterval!);
                this.gameTimeRemaining = 0;
            }

            this.broadcastGameState();
        }, 1000);
    }

    private broadcastGameState(): void {
        const t = this.gameTimeRemaining;
        const mins = Math.floor(t / 60);
        const secs = t % 60;
        const timerDisplay = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        const timerPercent = (t / 420) * 100;

        const elapsed = 420 - t;
        let phase: string;
        let score: string;
        let scoreColor = '';

        if (t <= 0) {
            phase = 'Inning Concluded';
            score = '0';
        } else if (elapsed < 10) {
            phase = 'Inning Commencement';
            score = '0';
        } else if (elapsed < 120) {
            phase = 'First Batch Entry (4 Assailants)';
            score = '0';
        } else if (elapsed < 240) {
            phase = 'Second Batch Entry (4 Assailants)';
            score = '0';
        } else if (elapsed < 360) {
            phase = 'Trailer Active (Trench 5)';
            score = '1';
        } else {
            phase = 'Tond Triggered (Defenders Flip)';
            score = '18 (Lona Achieved!)';
            scoreColor = 'hsl(150, 80%, 65%)';
        }

        this.onGameStateChange?.({ phase, score, scoreColor, timeRemaining: t, timerDisplay, timerPercent });
    }

    // ------------------------------------------------------------------
    // Private: Helpers
    // ------------------------------------------------------------------

    private getActivePlayerMesh(): BABYLON.Mesh | undefined {
        return this.players.get(this.activePlayerKey)?.mesh;
    }
}
