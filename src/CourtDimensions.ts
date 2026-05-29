/**
 * CourtDimensions.ts
 * 
 * Pure mathematical logic and coordinate limits for Wanjh Wati.
 * Separated from rendering scripts to support future server-side multiplayer validation.
 * All positions are calculated relative to the spatial origin (0, 0, 0):
 *   - Origin: Intersection of Kapalpati (Trench 1) and Surpati (central longitudinal track)
 *   - Z-axis: Longitudinal progression down the court (0 to 109.08 ft)
 *   - X-axis: Lateral movement across the court (-14.54 ft to +14.54 ft)
 *   - Y-axis: Vertical height (ground level = 0.0 m, character midpoint = 0.9 m)
 */

export const FEET_TO_METERS = 0.3048;
export const METERS_TO_FEET = 1 / 0.3048;

export const COURT_CONFIG = {
    // Length: 109 ft 1 in (109.0833 ft => 33.2486 m)
    lengthFt: 109.0833,
    lengthM: 109.0833 * FEET_TO_METERS,

    // Width: 29 ft 1 in (29.0833 ft => 8.8646 m)
    widthFt: 29.0833,
    widthM: 29.0833 * FEET_TO_METERS,

    // Overrun Buffer: 10 ft surrounding the court (3.048 m)
    overrunFt: 10.0,
    overrunM: 10.0 * FEET_TO_METERS,

    // Trench Width: 13 inches (1.0833 ft => 0.3302 m)
    trenchWidthFt: 1.0833,
    trenchWidthM: 1.0833 * FEET_TO_METERS,

    // Side buffer: Standard defenders slide up to 3 ft away from the court side boundaries
    // Court half-width = 14.54 ft. Slider limit = 14.54 - 3.0 = 11.54 ft (3.517 m)
    defenderSlideLimitFt: 11.5417,
    defenderSlideLimitM: 11.5417 * FEET_TO_METERS,

    // Character size
    capsuleHeightM: 1.8,
    capsuleRadiusM: 0.25,
    capsuleMidpointYM: 0.9,
};

// Center Z-coordinates for all 9 Patis (latitudinal trenches) in feet
export const TRENCH_Z_COORDINATES_FT: number[] = [
    0.00,   // Trench 1 (Kapalpati - Front Start Line)
    11.08,  // Trench 2 (Chamber 1-2 divider)
    22.16,  // Trench 3 (Chamber 2-3 divider)
    33.24,  // Trench 4 (Chamber 3-4 divider)
    44.32,  // Trench 5 (Chamber 4-5 divider)
    55.40,  // Trench 6 (Chamber 5-6 divider)
    66.48,  // Trench 7 (Chamber 6-7 divider)
    77.56,  // Trench 8 (Chamber 7-8 divider)
    89.08   // Trench 9 (Lonapati - Back End Line, explicit spec boundary)
];

// Center Z-coordinates for all 9 Patis in meters
export const TRENCH_Z_COORDINATES_M: number[] = TRENCH_Z_COORDINATES_FT.map(z => z * FEET_TO_METERS);

/**
 * Trench names for UI/HUD displays
 */
export const TRENCH_NAMES = [
    "Pati 1 (Kapalpati - Front Start)",
    "Pati 2",
    "Pati 3",
    "Pati 4",
    "Pati 5",
    "Pati 6",
    "Pati 7",
    "Pati 8",
    "Pati 9 (Lonapati - Back End)"
];

/**
 * Checks if a position in meters is within the physical court lines.
 */
export function isWithinCourt(xM: number, zM: number): boolean {
    const halfWidth = COURT_CONFIG.widthM / 2;
    return xM >= -halfWidth && xM <= halfWidth && zM >= 0 && zM <= COURT_CONFIG.lengthM;
}

/**
 * Checks if a position in meters is within the outer overrun boundary buffer.
 */
export function isWithinBoundaryBuffer(xM: number, zM: number): boolean {
    const maxHalfWidth = (COURT_CONFIG.widthM / 2) + COURT_CONFIG.overrunM;
    const minZ = -COURT_CONFIG.overrunM;
    const maxZ = COURT_CONFIG.lengthM + COURT_CONFIG.overrunM;
    return xM >= -maxHalfWidth && xM <= maxHalfWidth && zM >= minZ && zM <= maxZ;
}

/**
 * Determines which playing chamber (1 to 8) a coordinate lies in, or returns null/0 if not in a chamber.
 */
export function getChamberIndex(zM: number): number | null {
    const zFt = zM * METERS_TO_FEET;
    
    // There are 8 chambers between the 9 trenches
    for (let i = 0; i < 8; i++) {
        const startZ = TRENCH_Z_COORDINATES_FT[i];
        const endZ = TRENCH_Z_COORDINATES_FT[i + 1];
        
        // Define chamber bounds excluding the actual trench width
        const halfTrench = COURT_CONFIG.trenchWidthFt / 2;
        if (zFt > (startZ + halfTrench) && zFt < (endZ - halfTrench)) {
            return i + 1; // 1-based index
        }
    }
    return null;
}

/**
 * Returns details of the closest latitudinal trench to a given Z coordinate in meters.
 */
export function getClosestTrench(zM: number): { index: number; name: string; distanceM: number; zM: number } {
    let closestIndex = 0;
    let minDistance = Infinity;

    for (let i = 0; i < TRENCH_Z_COORDINATES_M.length; i++) {
        const dist = Math.abs(zM - TRENCH_Z_COORDINATES_M[i]);
        if (dist < minDistance) {
            minDistance = dist;
            closestIndex = i;
        }
    }

    return {
        index: closestIndex + 1, // 1-based index for UI
        name: TRENCH_NAMES[closestIndex],
        distanceM: minDistance,
        zM: TRENCH_Z_COORDINATES_M[closestIndex]
    };
}

/**
 * Interface representing spatial boundary checks for the three player roles
 */
export interface PlayerBoundsCheck {
    isValid: boolean;
    clampedXM: number;
    clampedZM: number;
}

/**
 * Validates and clamps movement for Assailants (Lonawale).
 * Assailants have full court freedom + outer boundary overrun zone.
 */
export function constrainAssailant(xM: number, zM: number): PlayerBoundsCheck {
    const maxHalfWidth = (COURT_CONFIG.widthM / 2) + COURT_CONFIG.overrunM;
    const minZ = -COURT_CONFIG.overrunM;
    const maxZ = COURT_CONFIG.lengthM + COURT_CONFIG.overrunM;

    let clampedX = Math.max(-maxHalfWidth, Math.min(maxHalfWidth, xM));
    let clampedZ = Math.max(minZ, Math.min(maxZ, zM));
    
    return {
        isValid: (clampedX === xM && clampedZ === zM),
        clampedXM: clampedX,
        clampedZM: clampedZ
    };
}

/**
 * Validates and clamps movement for a Standard Defender (Patiwala) assigned to a trench.
 * Restricted to:
 *   - Z: within their assigned trench width (z_i +/- 13 inches / 2)
 *   - X: within lateral limits (court width/2 - 3 ft side buffer)
 */
export function constrainPatiwala(xM: number, zM: number, trenchIndex: number): PlayerBoundsCheck {
    // Convert 1-based trench index to 0-based array index
    const idx = Math.max(0, Math.min(8, trenchIndex - 1));
    const targetZ_M = TRENCH_Z_COORDINATES_M[idx];
    
    const halfTrenchM = COURT_CONFIG.trenchWidthM / 2;
    const slideLimitM = COURT_CONFIG.defenderSlideLimitM;

    let clampedX = Math.max(-slideLimitM, Math.min(slideLimitM, xM));
    let clampedZ = Math.max(targetZ_M - halfTrenchM, Math.min(targetZ_M + halfTrenchM, zM));

    return {
        isValid: (clampedX === xM && clampedZ === zM),
        clampedXM: clampedX,
        clampedZM: clampedZ
    };
}

/**
 * Validates and clamps movement for the Lead Defender (Surr).
 * Constrained to:
 *   - Option A: Front trench (Trench 1) - x in [-11.54 ft, 11.54 ft], z in [-0.54 ft, 0.54 ft]
 *   - Option B: Central longitudinal surpati track - x in [-0.54 ft, 0.54 ft], z in [0 ft, 89.08 ft]
 */
export function constrainSurr(xM: number, zM: number): PlayerBoundsCheck {
    const halfTrenchM = COURT_CONFIG.trenchWidthM / 2;
    const slideLimitM = COURT_CONFIG.defenderSlideLimitM;
    const surrMaxZM = TRENCH_Z_COORDINATES_M[8]; // 89.08 ft (Trench 9 center)

    // Option A (Front Trench) limits
    const inFrontTrenchX = xM >= -slideLimitM && xM <= slideLimitM;
    const inFrontTrenchZ = zM >= -halfTrenchM && zM <= halfTrenchM;

    // Option B (Surpati Track) limits
    const inSurpatiX = xM >= -halfTrenchM && xM <= halfTrenchM;
    const inSurpatiZ = zM >= 0 && zM <= surrMaxZM;

    // Determine which constraint it is closer to and clamp accordingly
    // Option A: distance to front trench center (z=0)
    // Option B: distance to longitudinal center line (x=0)
    const distToFrontTrench = Math.abs(zM);
    const distToSurpati = Math.abs(xM);

    let clampedX = xM;
    let clampedZ = zM;

    if (distToFrontTrench < distToSurpati && zM <= halfTrenchM && zM >= -halfTrenchM) {
        // Clamp to Front Trench (Option A)
        clampedX = Math.max(-slideLimitM, Math.min(slideLimitM, xM));
        clampedZ = Math.max(-halfTrenchM, Math.min(halfTrenchM, zM));
    } else {
        // Clamp to Surpati Track (Option B)
        clampedX = Math.max(-halfTrenchM, Math.min(halfTrenchM, xM));
        clampedZ = Math.max(0, Math.min(surrMaxZM, zM));
    }

    // Check if the input coordinate was valid under either Option A or Option B
    const isValid = (inFrontTrenchX && inFrontTrenchZ) || (inSurpatiX && inSurpatiZ);

    return {
        isValid,
        clampedXM: clampedX,
        clampedZM: clampedZ
    };
}
