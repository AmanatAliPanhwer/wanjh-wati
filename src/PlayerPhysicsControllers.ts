import * as BABYLON from '@babylonjs/core';
import HavokPhysics from '@babylonjs/havok';
import { COURT_CONFIG, TRENCH_Z_COORDINATES_M } from './CourtDimensions';

export interface IPlayerPhysicsController {
    mesh: BABYLON.Mesh;
    preStep(_dt: number): void;
    applyVelocity(vx: number, vz: number): void;
    getPosition(): BABYLON.Vector3;
}

/**
 * Manages the Havok physics engine instance, sets up 60 Hz fixed stepping,
 * and maintains the list of registered player controllers.
 */
export class WanjhWatiPhysicsManager {
    private scene: BABYLON.Scene;
    private engine: BABYLON.Engine;
    private controllers: IPlayerPhysicsController[] = [];
    private initialized: boolean = false;

    constructor(scene: BABYLON.Scene, engine: BABYLON.Engine) {
        this.scene = scene;
        this.engine = engine;
    }

    /**
     * Factory function to initialize Havok and enable scene physics
     */
    public static async Create(scene: BABYLON.Scene, engine: BABYLON.Engine): Promise<WanjhWatiPhysicsManager> {
        const manager = new WanjhWatiPhysicsManager(scene, engine);
        await manager.initialize();
        return manager;
    }

    private async initialize(): Promise<void> {
        if (this.initialized) return;

        // 1. Asynchronously load the Havok WASM instance
        const havokInstance = await HavokPhysics({
            locateFile: () => "/HavokPhysics.wasm"
        });
        
        // 2. Initialize the Havok plugin with zero gravity
        // We use zero gravity because players are clamped to the 2D court floor plane
        const havokPlugin = new BABYLON.HavokPlugin(true, havokInstance);
        this.scene.enablePhysics(new BABYLON.Vector3(0, 0, 0), havokPlugin);

        // 3. Configure the physics time step (1/60s = 16.67ms)
        const physicsEngine = this.scene.getPhysicsEngine();
        if (physicsEngine) {
            physicsEngine.setTimeStep(1 / 60);
        }

        // 4. Hook player constraints logic into the fixed update cycle
        // If deterministicLockstep is enabled, onBeforeStepObservable fires exactly at 60 Hz
        this.scene.onBeforeStepObservable.add(() => {
            this.stepPhysicsControllers(1 / 60);
        });

        // Fallback for variable-frame-rate rendering (if lockstep is disabled in engine config)
        if (!this.engine.isDeterministicLockStep()) {
            console.warn("WanjhWatiPhysicsManager: Deterministic lockstep is disabled on the engine. Falling back to scene onBeforePhysicsObservable.");
            this.scene.onBeforePhysicsObservable.add(() => {
                const physicsEngine = this.scene.getPhysicsEngine();
                const stepTime = physicsEngine ? physicsEngine.getTimeStep() : 1 / 60;
                this.stepPhysicsControllers(stepTime);
            });
        }

        this.initialized = true;
        console.log("Havok Physics initialized and 60 Hz stepping loop bound successfully.");
    }

    public registerController(controller: IPlayerPhysicsController): void {
        this.controllers.push(controller);
    }

    public stepPhysicsControllers(dt: number): void {
        this.controllers.forEach(ctrl => ctrl.preStep(dt));
    }
}

/**
 * Controller for standard defenders (Patiwalas).
 * Enforces:
 *   - Locked rotational axes (freeze angular inertia).
 *   - 1D lateral sliding only (Y and Z velocity set to 0).
 *   - Z constrained to assigned trench center line (z_i +/- 13 inches / 2).
 *   - X constrained within lateral sliding limits (+/- 11.54 ft).
 */
export class DefenderPhysicsController implements IPlayerPhysicsController {
    public mesh: BABYLON.Mesh;
    private aggregate: BABYLON.PhysicsAggregate;
    private assignedTrenchZ: number;

    constructor(mesh: BABYLON.Mesh, trenchIndex: number, scene: BABYLON.Scene) {
        this.mesh = mesh;
        
        // 1-based index mapped to 0-based coordinate
        const idx = Math.max(0, Math.min(8, trenchIndex - 1));
        this.assignedTrenchZ = TRENCH_Z_COORDINATES_M[idx];

        // Ensure mesh starts at correct grounded trench coordinate
        this.mesh.position.set(this.mesh.position.x, COURT_CONFIG.capsuleMidpointYM, this.assignedTrenchZ);

        // Create character capsule physics aggregate
        this.aggregate = new BABYLON.PhysicsAggregate(
            this.mesh,
            BABYLON.PhysicsShapeType.CAPSULE,
            { mass: 75, friction: 0.2, restitution: 0.0 },
            scene
        );

        const body = this.aggregate.body;
        body.disablePreStep = false; // Allow position to sync bi-directionally

        // Lock all rotational axes to keep character facing forward
        body.setMassProperties({
            inertia: BABYLON.Vector3.ZeroReadOnly
        });
    }

    public preStep(_dt: number): void {
        const body = this.aggregate.body;
        const currentVelocity = new BABYLON.Vector3();
        body.getLinearVelocityToRef(currentVelocity);

        // 1. Decouple movement: Cancel out Z (longitudinal) and Y (vertical) velocities
        body.setLinearVelocity(new BABYLON.Vector3(currentVelocity.x, 0, 0));

        // 2. Keep the character grounded at half-height (y = 0.9m)
        this.mesh.position.y = COURT_CONFIG.capsuleMidpointYM;

        // 3. Keep the character strictly locked to the center of their assigned trench line
        this.mesh.position.z = this.assignedTrenchZ;

        // 4. Clamp the lateral X position within the 11.54 ft sliding limit (3.52m)
        const slideLimit = COURT_CONFIG.defenderSlideLimitM;
        if (Math.abs(this.mesh.position.x) > slideLimit) {
            this.mesh.position.x = Math.sign(this.mesh.position.x) * slideLimit;
            body.setLinearVelocity(BABYLON.Vector3.ZeroReadOnly);
        }

    }

    public applyVelocity(vx: number, _vz: number): void {
        // Standard defenders can only receive X velocity, block Y and Z velocity updates
        this.aggregate.body.setLinearVelocity(new BABYLON.Vector3(vx, 0, 0));
    }

    public getPosition(): BABYLON.Vector3 {
        return this.mesh.position;
    }
}

/**
 * Controller for Assailants (Lonawale).
 * Enforces:
 *   - Locked rotational axes.
 *   - Y velocity clamped to 0 (2D movement).
 *   - X and Z clamped to full court boundaries (x in +/- 14.54 ft, z in 0 to 109.08 ft).
 */
export class AssailantPhysicsController implements IPlayerPhysicsController {
    public mesh: BABYLON.Mesh;
    private aggregate: BABYLON.PhysicsAggregate;

    constructor(mesh: BABYLON.Mesh, scene: BABYLON.Scene) {
        this.mesh = mesh;

        // Ground player at setup
        this.mesh.position.y = COURT_CONFIG.capsuleMidpointYM;

        // Create character capsule physics aggregate
        this.aggregate = new BABYLON.PhysicsAggregate(
            this.mesh,
            BABYLON.PhysicsShapeType.CAPSULE,
            { mass: 75, friction: 0.2, restitution: 0.0 },
            scene
        );

        const body = this.aggregate.body;
        body.disablePreStep = false;

        // Lock all rotational axes
        body.setMassProperties({
            inertia: BABYLON.Vector3.ZeroReadOnly
        });
    }

    public preStep(_dt: number): void {
        const body = this.aggregate.body;
        const currentVelocity = new BABYLON.Vector3();
        body.getLinearVelocityToRef(currentVelocity);

        // 1. Force Y vertical velocity to 0 (grounded)
        body.setLinearVelocity(new BABYLON.Vector3(currentVelocity.x, 0, currentVelocity.z));

        // 2. Keep grounded
        this.mesh.position.y = COURT_CONFIG.capsuleMidpointYM;

        // 3. Enforce X bounds: court width/2 = 14.54 ft (4.43m)
        const halfWidth = COURT_CONFIG.widthM / 2;
        let clampedX = this.mesh.position.x;
        let targetVx = currentVelocity.x;

        if (Math.abs(this.mesh.position.x) > halfWidth) {
            clampedX = Math.sign(this.mesh.position.x) * halfWidth;
            targetVx = 0;
        }

        // 4. Enforce Z bounds: 0 to 109.08 ft (33.25m)
        const length = COURT_CONFIG.lengthM;
        let clampedZ = this.mesh.position.z;
        let targetVz = currentVelocity.z;

        if (this.mesh.position.z < 0) {
            clampedZ = 0;
            targetVz = 0;
        } else if (this.mesh.position.z > length) {
            clampedZ = length;
            targetVz = 0;
        }

        this.mesh.position.x = clampedX;
        this.mesh.position.z = clampedZ;

        // Apply velocities and sync physics body
        body.setLinearVelocity(new BABYLON.Vector3(targetVx, 0, targetVz));
    }

    public applyVelocity(vx: number, vz: number): void {
        this.aggregate.body.setLinearVelocity(new BABYLON.Vector3(vx, 0, vz));
    }

    public getPosition(): BABYLON.Vector3 {
        return this.mesh.position;
    }
}

/**
 * Controller for the Lead Defender (Surr).
 * Enforces:
 *   - Locked rotational axes.
 *   - Restricted to T-shaped movement corridors:
 *       - Front Trench: x in +/- 11.54 ft when z in +/- 0.54 ft.
 *       - Central Surpati Track: z in 0 to 89.08 ft when x in +/- 0.54 ft.
 *   - Dynamically checks spatial quadrants and locks velocities along invalid paths.
 */
export class LeadDefenderPhysicsController implements IPlayerPhysicsController {
    public mesh: BABYLON.Mesh;
    private aggregate: BABYLON.PhysicsAggregate;

    constructor(mesh: BABYLON.Mesh, scene: BABYLON.Scene) {
        this.mesh = mesh;

        // Start Surr at Kapalpati & Surpati intersection (0, 0.9, 0)
        this.mesh.position.set(0, COURT_CONFIG.capsuleMidpointYM, 0);

        this.aggregate = new BABYLON.PhysicsAggregate(
            this.mesh,
            BABYLON.PhysicsShapeType.CAPSULE,
            { mass: 75, friction: 0.2, restitution: 0.0 },
            scene
        );

        const body = this.aggregate.body;
        body.disablePreStep = false;

        body.setMassProperties({
            inertia: BABYLON.Vector3.ZeroReadOnly
        });
    }

    public preStep(_dt: number): void {
        const body = this.aggregate.body;
        const currentVelocity = new BABYLON.Vector3();
        body.getLinearVelocityToRef(currentVelocity);

        const xM = this.mesh.position.x;
        const zM = this.mesh.position.z;

        // Dimension thresholds (converted from ft to meters)
        const halfTrenchM = COURT_CONFIG.trenchWidthM / 2; // 0.54 ft (0.165m)
        const slideLimitM = COURT_CONFIG.defenderSlideLimitM; // 11.54 ft (3.52m)
        const trackLimitM = TRENCH_Z_COORDINATES_M[8]; // 89.08 ft (27.15m)

        let targetVx = currentVelocity.x;
        let targetVz = currentVelocity.z;

        // Quadrant evaluation to enforce T-shape sliding corridor
        if (Math.abs(xM) > halfTrenchM) {
            // Surr has slid into the Front Trench (outside the central track)
            // Lock longitudinal (Z) movement, lock position to trench center (z=0)
            targetVz = 0;
            this.mesh.position.z = 0;

            // Enforce lateral sliding limits
            if (Math.abs(xM) > slideLimitM) {
                this.mesh.position.x = Math.sign(xM) * slideLimitM;
                targetVx = 0;
            }
        } else if (zM > halfTrenchM) {
            // Surr has moved up the central Surpati track (outside the front trench)
            // Lock lateral (X) movement, lock position to central track center (x=0)
            targetVx = 0;
            this.mesh.position.x = 0;

            // Enforce longitudinal progression limit (ends at 9th trench)
            if (zM > trackLimitM) {
                this.mesh.position.z = trackLimitM;
                targetVz = 0;
            }
        } else {
            // Surr is at the intersection (within +/- halfTrenchM along both axes)
            // Allow 2D velocity to choose a corridor path.
            // Ensure they cannot move behind the front line (z < -halfTrenchM)
            if (zM < -halfTrenchM) {
                this.mesh.position.z = -halfTrenchM;
                targetVz = Math.max(0, targetVz); // Keep velocity positive or 0
            }
        }

        // Grounding capsule midpoint (y = 0.9m)
        this.mesh.position.y = COURT_CONFIG.capsuleMidpointYM;

        // Apply updates
        body.setLinearVelocity(new BABYLON.Vector3(targetVx, 0, targetVz));
    }

    public applyVelocity(vx: number, vz: number): void {
        const body = this.aggregate.body;
        const currentVelocity = new BABYLON.Vector3();
        body.getLinearVelocityToRef(currentVelocity);

        const xM = this.mesh.position.x;
        const zM = this.mesh.position.z;
        const halfTrenchM = COURT_CONFIG.trenchWidthM / 2;

        // Filter velocity injection based on active track quadrant to avoid force fighting
        if (Math.abs(xM) > halfTrenchM) {
            // Inside front trench, ignore Z velocity
            body.setLinearVelocity(new BABYLON.Vector3(vx, 0, 0));
        } else if (zM > halfTrenchM) {
            // Inside central track, ignore X velocity
            body.setLinearVelocity(new BABYLON.Vector3(0, 0, vz));
        } else {
            // Inside intersection, allow both
            body.setLinearVelocity(new BABYLON.Vector3(vx, 0, vz));
        }
    }

    public getPosition(): BABYLON.Vector3 {
        return this.mesh.position;
    }
}
