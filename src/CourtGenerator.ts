import * as BABYLON from '@babylonjs/core';
import { COURT_CONFIG, TRENCH_Z_COORDINATES_M } from './CourtDimensions';

export class CourtGenerator {
    private scene: BABYLON.Scene;

    // Main structural meshes
    public courtFloorMesh!: BABYLON.Mesh;
    public overrunBufferMesh!: BABYLON.Mesh;
    public surpatiTrenchMesh!: BABYLON.Mesh;
    public patiTrenchMeshes: BABYLON.Mesh[] = [];
    public boundaryLinesParent!: BABYLON.TransformNode;
    public propsParent!: BABYLON.TransformNode;

    // Debug overlays
    private gridOverlay: BABYLON.Nullable<BABYLON.Mesh> = null;
    private limitsOverlay: BABYLON.Nullable<BABYLON.TransformNode> = null;
    private debugCapsulesParent: BABYLON.Nullable<BABYLON.TransformNode> = null;

    // Materials
    private clayMaterial!: BABYLON.StandardMaterial;
    private bufferMaterial!: BABYLON.StandardMaterial;
    private trenchMaterial!: BABYLON.StandardMaterial;
    private chalkLineMaterial!: BABYLON.StandardMaterial;
    private clayPotMaterial!: BABYLON.StandardMaterial;
    private debugLimitMaterial!: BABYLON.StandardMaterial;
    private debugCapsuleMaterial!: BABYLON.StandardMaterial;

    constructor(scene: BABYLON.Scene) {
        this.scene = scene;
        
        // Initialize materials & generate meshes
        this.createMaterials();
        this.buildCourt();
        this.buildOverrunBuffer();
        this.buildTrenches();
        this.buildBoundaryLines();
        this.buildCulturalProps();
        this.buildDebugOverlays();
    }

    /**
     * Programmatically create textures and materials using HSL-based colors and procedural noise
     */
    private createMaterials(): void {
        // Helper to generate a procedural clay/sand texture on a canvas
        const generateNoiseTexture = (
            name: string,
            baseColor: string, // HSL or Hex
            noiseColor: string,
            density: number,
            scale: number
        ): BABYLON.DynamicTexture => {
            const size = 512;
            const texture = new BABYLON.DynamicTexture(name, size, this.scene, true);
            const ctx = texture.getContext();
            
            // Fill base sand/clay color
            ctx.fillStyle = baseColor;
            ctx.fillRect(0, 0, size, size);
            
            // Generate fine noise details
            ctx.fillStyle = noiseColor;
            const dots = size * size * density;
            for (let i = 0; i < dots; i++) {
                const x = Math.random() * size;
                const y = Math.random() * size;
                const r = (0.5 + Math.random() * 1.5) * scale;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
            
            texture.update();
            return texture;
        };

        // 1. Sandy Clay Floor Material (Warm terracotta soil)
        this.clayMaterial = new BABYLON.StandardMaterial("clayMaterial", this.scene);
        // Base color: Terracotta clay (HSL: 30, 42%, 45%)
        const clayBase = "hsl(28, 42%, 44%)";
        const clayGrain = "hsl(28, 45%, 36%)";
        const clayDiffuseTex = generateNoiseTexture("clayDiffuse", clayBase, clayGrain, 0.08, 1);
        this.clayMaterial.diffuseTexture = clayDiffuseTex;
        this.clayMaterial.specularColor = new BABYLON.Color3(0.1, 0.08, 0.05);
        this.clayMaterial.roughness = 0.95;

        // 2. Overrun Buffer Material (Dark charcoal soil with HSL tint)
        this.bufferMaterial = new BABYLON.StandardMaterial("bufferMaterial", this.scene);
        const bufferBase = "hsl(220, 20%, 15%)";
        const bufferGrain = "hsl(220, 15%, 10%)";
        const bufferDiffuseTex = generateNoiseTexture("bufferDiffuse", bufferBase, bufferGrain, 0.06, 1.5);
        this.bufferMaterial.diffuseTexture = bufferDiffuseTex;
        this.bufferMaterial.specularColor = new BABYLON.Color3(0.05, 0.05, 0.08);
        this.bufferMaterial.roughness = 0.98;

        // 3. Trench Material (Darker, damp mud channel - HSL: 28, 30%, 20%)
        this.trenchMaterial = new BABYLON.StandardMaterial("trenchMaterial", this.scene);
        const trenchBase = "hsl(26, 35%, 18%)";
        const trenchGrain = "hsl(26, 40%, 12%)";
        const trenchDiffuseTex = generateNoiseTexture("trenchDiffuse", trenchBase, trenchGrain, 0.12, 0.8);
        this.trenchMaterial.diffuseTexture = trenchDiffuseTex;
        this.trenchMaterial.specularColor = new BABYLON.Color3(0.15, 0.12, 0.1);
        this.trenchMaterial.roughness = 0.85;

        // 4. Traditional Lime Chalk Lines
        this.chalkLineMaterial = new BABYLON.StandardMaterial("chalkLineMaterial", this.scene);
        // Pure lime chalk white
        this.chalkLineMaterial.diffuseColor = new BABYLON.Color3(0.92, 0.92, 0.90);
        this.chalkLineMaterial.emissiveColor = new BABYLON.Color3(0.15, 0.15, 0.15); // Subtle ambient glow
        this.chalkLineMaterial.specularColor = BABYLON.Color3.Black();

        // 5. Traditional Red Clay Pots (Water coolers)
        this.clayPotMaterial = new BABYLON.StandardMaterial("clayPotMaterial", this.scene);
        this.clayPotMaterial.diffuseColor = BABYLON.Color3.FromHexString("#cc6644");
        this.clayPotMaterial.specularColor = new BABYLON.Color3(0.2, 0.15, 0.1);
        this.clayPotMaterial.roughness = 0.8;

        // 6. Debug Toggles Materials
        this.debugLimitMaterial = new BABYLON.StandardMaterial("debugLimitMaterial", this.scene);
        this.debugLimitMaterial.diffuseColor = new BABYLON.Color3(0.1, 0.7, 1.0);
        this.debugLimitMaterial.emissiveColor = new BABYLON.Color3(0.05, 0.35, 0.5);
        this.debugLimitMaterial.alpha = 0.35;
        this.debugLimitMaterial.backFaceCulling = false;

        this.debugCapsuleMaterial = new BABYLON.StandardMaterial("debugCapsuleMaterial", this.scene);
        this.debugCapsuleMaterial.diffuseColor = new BABYLON.Color3(0.1, 0.9, 0.4);
        this.debugCapsuleMaterial.emissiveColor = new BABYLON.Color3(0.05, 0.45, 0.2);
        this.debugCapsuleMaterial.alpha = 0.25;
    }

    /**
     * Renders the primary court playing field mesh.
     * The Origin (0,0,0) is at the center of Kapalpati (Z = 0).
     * The mesh spans Z from 0 to COURT_CONFIG.lengthM.
     */
    private buildCourt(): void {
        this.courtFloorMesh = BABYLON.MeshBuilder.CreateGround("courtFloor", {
            width: COURT_CONFIG.widthM,
            height: COURT_CONFIG.lengthM,
            subdivisions: 4
        }, this.scene);

        // Ground is created centered at (0,0,0). Move it so Z extends from 0 to lengthM.
        this.courtFloorMesh.position.set(0, 0, COURT_CONFIG.lengthM / 2);
        this.courtFloorMesh.material = this.clayMaterial;
        this.courtFloorMesh.receiveShadows = true;
    }

    /**
     * Renders the outer overrun buffer zone (10 ft clear boundary surrounding the court).
     */
    private buildOverrunBuffer(): void {
        const bufferWidth = COURT_CONFIG.widthM + (COURT_CONFIG.overrunM * 2);
        const bufferLength = COURT_CONFIG.lengthM + (COURT_CONFIG.overrunM * 2);

        this.overrunBufferMesh = BABYLON.MeshBuilder.CreateGround("overrunBuffer", {
            width: bufferWidth,
            height: bufferLength,
            subdivisions: 4
        }, this.scene);

        // Position matches court center, but placed slightly lower (Y = -0.01) to prevent z-fighting
        this.overrunBufferMesh.position.set(0, -0.01, COURT_CONFIG.lengthM / 2);
        this.overrunBufferMesh.material = this.bufferMaterial;
        this.overrunBufferMesh.receiveShadows = true;
    }

    /**
     * Renders the 9 latitudinal trenches (Patis) and the central longitudinal trench (Surpati)
     * as structural depressions slightly below ground level.
     */
    private buildTrenches(): void {
        const depth = 0.03; // Slight depression depth (3 cm)
        const halfDepth = depth / 2;

        // 1. Build the central Surpati trench
        // Spans from Trench 1 (Z = 0) to Trench 9 (Z = 89.08 ft / 27.15m)
        const surrLengthM = TRENCH_Z_COORDINATES_M[8]; 
        
        this.surpatiTrenchMesh = BABYLON.MeshBuilder.CreateBox("surpatiTrench", {
            width: COURT_CONFIG.trenchWidthM,
            height: depth,
            depth: surrLengthM
        }, this.scene);

        // Place it centered on the X axis, depressed, extending from Z = 0 to Z = surrLengthM
        this.surpatiTrenchMesh.position.set(0, -halfDepth, surrLengthM / 2);
        this.surpatiTrenchMesh.material = this.trenchMaterial;
        this.surpatiTrenchMesh.receiveShadows = true;

        // 2. Build the 9 perpendicular Patis (latitudinal trenches)
        // Spans the entire court width (8.86 m)
        for (let i = 0; i < TRENCH_Z_COORDINATES_M.length; i++) {
            const patiName = `patiTrench_${i + 1}`;
            const patiMesh = BABYLON.MeshBuilder.CreateBox(patiName, {
                width: COURT_CONFIG.widthM,
                height: depth + 0.001, // Slightly higher to clear surpati intersections cleanly
                depth: COURT_CONFIG.trenchWidthM
            }, this.scene);

            const zPos = TRENCH_Z_COORDINATES_M[i];
            patiMesh.position.set(0, -halfDepth, zPos);
            patiMesh.material = this.trenchMaterial;
            patiMesh.receiveShadows = true;
            
            this.patiTrenchMeshes.push(patiMesh);
        }
    }

    /**
     * Programmatically draws traditional chalk line markings for boundaries and chambers
     */
    private buildBoundaryLines(): void {
        this.boundaryLinesParent = new BABYLON.TransformNode("boundaryLines", this.scene);
        const lineWidthM = 0.05; // 5 cm chalk line width
        const lineThickness = 0.002; // Very thin box (2 mm) raised above floor to prevent z-fighting

        const addChalkLine = (name: string, x: number, z: number, w: number, d: number): void => {
            const line = BABYLON.MeshBuilder.CreateBox(name, {
                width: w,
                height: lineThickness,
                depth: d
            }, this.scene);
            line.position.set(x, lineThickness / 2, z);
            line.material = this.chalkLineMaterial;
            line.parent = this.boundaryLinesParent;
        };

        const W = COURT_CONFIG.widthM;
        const L = COURT_CONFIG.lengthM;

        // A. Court Perimeter lines (Outline of the 33.25m x 8.86m court)
        // Left side line
        addChalkLine("line_left", -W / 2, L / 2, lineWidthM, L);
        // Right side line
        addChalkLine("line_right", W / 2, L / 2, lineWidthM, L);
        // Front boundary (Kapalpati)
        addChalkLine("line_front", 0, 0, W, lineWidthM);
        // Back boundary (Lonapati)
        addChalkLine("line_back", 0, L, W, lineWidthM);

        // B. Trench boundaries (borders highlighting the edges of all trenches)
        const halfTrench = COURT_CONFIG.trenchWidthM / 2;

        // Surpati borders (left and right of central line)
        addChalkLine("line_surpati_left", -halfTrench, TRENCH_Z_COORDINATES_M[8] / 2, lineWidthM, TRENCH_Z_COORDINATES_M[8]);
        addChalkLine("line_surpati_right", halfTrench, TRENCH_Z_COORDINATES_M[8] / 2, lineWidthM, TRENCH_Z_COORDINATES_M[8]);

        // Pati borders (front and back of each latitudinal trench)
        for (let i = 0; i < TRENCH_Z_COORDINATES_M.length; i++) {
            const centerZ = TRENCH_Z_COORDINATES_M[i];
            addChalkLine(`line_pati_${i + 1}_front`, 0, centerZ - halfTrench, W, lineWidthM);
            addChalkLine(`line_pati_${i + 1}_back`, 0, centerZ + halfTrench, W, lineWidthM);
        }
    }

    /**
     * Places traditional cultural props (traditional red clay pots / water coolers)
     * at key strategic locations surrounding the playfield.
     */
    private buildCulturalProps(): void {
        this.propsParent = new BABYLON.TransformNode("culturalProps", this.scene);

        // Helper to generate a traditional clay pot (water container)
        const createClayPot = (name: string, x: number, z: number): void => {
            const potParent = new BABYLON.TransformNode(name, this.scene);
            potParent.parent = this.propsParent;

            // 1. Pot Body (sphere)
            const body = BABYLON.MeshBuilder.CreateSphere(name + "_body", {
                diameter: 0.5,
                segments: 16
            }, this.scene);
            body.position.y = 0.25;
            body.material = this.clayPotMaterial;
            body.parent = potParent;

            // 2. Pot Neck (cylinder)
            const neck = BABYLON.MeshBuilder.CreateCylinder(name + "_neck", {
                height: 0.15,
                diameterTop: 0.25,
                diameterBottom: 0.2
            }, this.scene);
            neck.position.y = 0.5;
            neck.material = this.clayPotMaterial;
            neck.parent = potParent;

            // 3. Pot Rim (torus)
            const rim = BABYLON.MeshBuilder.CreateTorus(name + "_rim", {
                diameter: 0.25,
                thickness: 0.05,
                tessellation: 16
            }, this.scene);
            rim.position.y = 0.58;
            rim.rotation.x = Math.PI / 2;
            rim.material = this.clayPotMaterial;
            rim.parent = potParent;

            // Position the composite prop at ground level
            potParent.position.set(x, 0, z);
        };

        // Place pots at the four outer corners of the court (just outside boundary line)
        const W_offset = (COURT_CONFIG.widthM / 2) + 0.6;
        const L_start = -0.6;
        const L_end = COURT_CONFIG.lengthM + 0.6;

        createClayPot("pot_front_left", -W_offset, L_start);
        createClayPot("pot_front_right", W_offset, L_start);
        createClayPot("pot_back_left", -W_offset, L_end);
        createClayPot("pot_back_right", W_offset, L_end);
    }

    /**
     * Instantiates toggleable debug overlays for visual validation
     */
    private buildDebugOverlays(): void {
        // 1. Coordinates Grid Overlay
        this.gridOverlay = new BABYLON.Mesh("gridOverlay", this.scene);
        const W = COURT_CONFIG.widthM;
        const L = COURT_CONFIG.lengthM;

        // Latitudinal grid lines (every 2 meters, plus exact trench Z positions in green)
        const addGridLine = (z: number, color: BABYLON.Color4): void => {
            const start = new BABYLON.Vector3(-W / 2 - 1, 0.005, z);
            const end = new BABYLON.Vector3(W / 2 + 1, 0.005, z);
            const line = BABYLON.MeshBuilder.CreateLines(`grid_z_${z}`, {
                points: [start, end],
                updatable: false
            }, this.scene);
            line.color = new BABYLON.Color3(color.r, color.g, color.b);
            line.parent = this.gridOverlay;
        };

        // Draw general grid lines (every 5 meters)
        for (let z = 0; z <= L; z += 5) {
            addGridLine(z, new BABYLON.Color4(0.4, 0.4, 0.4, 0.5));
        }

        // Longitudinal grid lines
        const addLongLine = (x: number, color: BABYLON.Color4): void => {
            const start = new BABYLON.Vector3(x, 0.005, -2);
            const end = new BABYLON.Vector3(x, 0.005, L + 2);
            const line = BABYLON.MeshBuilder.CreateLines(`grid_x_${x}`, {
                points: [start, end],
                updatable: false
            }, this.scene);
            line.color = new BABYLON.Color3(color.r, color.g, color.b);
            line.parent = this.gridOverlay;
        };

        // Draw general longitudinal lines
        for (let x = -Math.floor(W / 2); x <= Math.floor(W / 2); x += 2) {
            if (x !== 0) {
                addLongLine(x, new BABYLON.Color4(0.4, 0.4, 0.4, 0.5));
            }
        }

        // Highlight center axis (Surpati) and boundary lanes (X = +/- 11.54ft / 3.52m)
        addLongLine(0, new BABYLON.Color4(1.0, 0.5, 0.0, 0.8)); // Surpati center
        addLongLine(-COURT_CONFIG.defenderSlideLimitM, new BABYLON.Color4(0.0, 0.7, 1.0, 0.8)); // Left slide boundary
        addLongLine(COURT_CONFIG.defenderSlideLimitM, new BABYLON.Color4(0.0, 0.7, 1.0, 0.8));  // Right slide boundary

        // 2. Defender limits overlay (Visual limits of standard defenders sliding lanes)
        this.limitsOverlay = new BABYLON.TransformNode("limitsOverlay", this.scene);
        const limitHeight = 0.05;

        // Render rectangles representing standard defender (Patiwala) movement volumes
        for (let i = 0; i < TRENCH_Z_COORDINATES_M.length; i++) {
            const zVal = TRENCH_Z_COORDINATES_M[i];
            const limitBox = BABYLON.MeshBuilder.CreateBox(`limitBox_pati_${i+1}`, {
                width: COURT_CONFIG.defenderSlideLimitM * 2, // 23.08 ft (width defenders can cover)
                height: limitHeight,
                depth: COURT_CONFIG.trenchWidthM
            }, this.scene);
            
            limitBox.position.set(0, limitHeight / 2 + 0.005, zVal);
            limitBox.material = this.debugLimitMaterial;
            limitBox.parent = this.limitsOverlay;
        }

        // Render the Surr (Lead Defender) Central Track movement volume
        const surrMaxZM = TRENCH_Z_COORDINATES_M[8];
        const surrBox = BABYLON.MeshBuilder.CreateBox("limitBox_surr_track", {
            width: COURT_CONFIG.trenchWidthM,
            height: limitHeight + 0.002,
            depth: surrMaxZM
        }, this.scene);
        surrBox.position.set(0, limitHeight / 2 + 0.006, surrMaxZM / 2);
        surrBox.material = this.debugLimitMaterial;
        surrBox.parent = this.limitsOverlay;

        // 3. Setup Character Collision Capsule Bounds
        this.debugCapsulesParent = new BABYLON.TransformNode("debugCapsulesParent", this.scene);
        
        // Spawn representative capsules for testing layouts
        // Lead Defender (Surr) at Origin (0, 0, 0)
        this.spawnDebugCapsule("capsule_surr_lead", 0, 0, "Lead Defender (Surr)");
        // Standard Defender (Patiwala 3) on Trench 3, slid right
        this.spawnDebugCapsule("capsule_pati_3", COURT_CONFIG.defenderSlideLimitM - 1, TRENCH_Z_COORDINATES_M[2], "Patiwala 3");
        // Standard Defender (Patiwala 6) on Trench 6, slid left
        this.spawnDebugCapsule("capsule_pati_6", -COURT_CONFIG.defenderSlideLimitM + 1, TRENCH_Z_COORDINATES_M[5], "Patiwala 6");
        // Assailant (Lonawala) in Chamber 4
        const chamber4CenterZ = (TRENCH_Z_COORDINATES_M[3] + TRENCH_Z_COORDINATES_M[4]) / 2;
        this.spawnDebugCapsule("capsule_assailant_1", 2.0, chamber4CenterZ, "Assailant 1");

        // Hide debug overlays by default, user can toggle them on
        this.toggleGridOverlay(true);
        this.toggleBufferOverlay(true);
        this.toggleLimitsOverlay(true);
        this.toggleDebugCapsules(true);
    }

    /**
     * Helper to spawn a debug representation of a character capsule
     */
    private spawnDebugCapsule(name: string, x: number, z: number, labelText: string): void {
        if (!this.debugCapsulesParent) return;

        const capsuleNode = new BABYLON.TransformNode(name + "_root", this.scene);
        capsuleNode.parent = this.debugCapsulesParent;
        capsuleNode.position.set(x, 0, z);

        // Height = 1.8m, Radius = 0.25m
        const capsule = BABYLON.MeshBuilder.CreateCapsule(name + "_mesh", {
            height: COURT_CONFIG.capsuleHeightM,
            radius: COURT_CONFIG.capsuleRadiusM
        }, this.scene);
        
        // Set origin of mesh to bottom of capsule (so position matches ground level)
        capsule.position.y = COURT_CONFIG.capsuleMidpointYM;
        capsule.material = this.debugCapsuleMaterial;
        capsule.parent = capsuleNode;

        // Draw visual face vector arrow (to show player direction)
        const arrow = BABYLON.MeshBuilder.CreateCylinder(name + "_arrow", {
            height: 0.4,
            diameterTop: 0.0,
            diameterBottom: 0.1
        }, this.scene);
        arrow.position.set(0, 0.7, 0.3); // Relative to capsule center (Y=0.9, so 0.9 + 0.7 = 1.6m)
        arrow.rotation.x = Math.PI / 2; // point forward (+Z)
        arrow.material = this.chalkLineMaterial;
        arrow.parent = capsule;

        // Create a billboard text label above character
        const labelCanvas = document.createElement("canvas");
        labelCanvas.width = 256;
        labelCanvas.height = 64;
        const ctx = labelCanvas.getContext("2d");
        if (ctx) {
            ctx.fillStyle = "rgba(0,0,0,0.6)";
            ctx.fillRect(0, 0, 256, 64);
            ctx.strokeStyle = "#00b2ff";
            ctx.lineWidth = 2;
            ctx.strokeRect(0, 0, 256, 64);
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 20px 'Space Grotesk'";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(labelText, 128, 32);
        }

        const labelTexture = new BABYLON.DynamicTexture(name + "_labelTex", labelCanvas, this.scene);
        const labelMaterial = new BABYLON.StandardMaterial(name + "_labelMat", this.scene);
        labelMaterial.diffuseTexture = labelTexture;
        labelMaterial.specularColor = BABYLON.Color3.Black();
        labelMaterial.emissiveColor = BABYLON.Color3.White();

        const labelPlane = BABYLON.MeshBuilder.CreatePlane(name + "_labelPlane", {
            width: 1.2,
            height: 0.3
        }, this.scene);
        labelPlane.position.set(0, 1.2, 0); // Relative to capsule center (Y=0.9, so 0.9 + 1.2 = 2.1m)
        labelPlane.material = labelMaterial;
        labelPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
        labelPlane.parent = capsule;
    }

    // Toggle controls
    public toggleGridOverlay(show: boolean): void {
        if (this.gridOverlay) {
            this.gridOverlay.setEnabled(show);
        }
    }

    public toggleBufferOverlay(show: boolean): void {
        if (this.overrunBufferMesh) {
            this.overrunBufferMesh.setEnabled(show);
        }
    }

    public toggleLimitsOverlay(show: boolean): void {
        if (this.limitsOverlay) {
            this.limitsOverlay.setEnabled(show);
        }
    }

    public toggleDebugCapsules(show: boolean): void {
        if (this.debugCapsulesParent) {
            this.debugCapsulesParent.setEnabled(show);
        }
    }
}
