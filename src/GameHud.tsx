import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine, CursorTelemetry, GameState, PlayerKey } from './GameEngine';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface OverlayToggles {
    grid: boolean;
    buffer: boolean;
    limits: boolean;
    capsules: boolean;
}

type CameraMode = 'orbit' | 'surr' | 'topdown';

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const PLAYER_OPTIONS: { key: PlayerKey; label: string }[] = [
    { key: 'surr', label: 'Lead Defender (Surr)' },
    { key: 'pati3', label: 'Patiwala 3 (Trench 3)' },
    { key: 'pati6', label: 'Patiwala 6 (Trench 6)' },
    { key: 'assailant', label: 'Assailant 1' },
];

const CAMERA_OPTIONS: { mode: CameraMode; label: string }[] = [
    { mode: 'orbit', label: 'Orbit View' },
    { mode: 'surr', label: 'Surr Track View' },
    { mode: 'topdown', label: 'Top-Down View' },
];

const OVERLAY_ITEMS: { key: keyof OverlayToggles; label: string }[] = [
    { key: 'grid', label: 'Coordinate Grid Overlay' },
    { key: 'buffer', label: 'Overrun Buffer (10 ft)' },
    { key: 'limits', label: 'Defender Trench Limits' },
    { key: 'capsules', label: 'Character Capsule Bounds' },
];

const DEFAULT_CURSOR: CursorTelemetry = {
    xM: NaN, zM: NaN, xFt: NaN, zFt: NaN,
    chamberLabel: 'None', isInChamber: false, trenchLabel: 'None'
};

const DEFAULT_GAME_STATE: GameState = {
    phase: 'Initializing…',
    score: '0',
    scoreColor: '',
    timeRemaining: 420,
    timerDisplay: '07:00',
    timerPercent: 100,
};

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────

const GameHud: React.FC = () => {
    // Engine ref (persisted across renders, NOT in state)
    const engineRef = useRef<GameEngine | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    // Live telemetry
    const [cursor, setCursor] = useState<CursorTelemetry>(DEFAULT_CURSOR);
    const [gameState, setGameState] = useState<GameState>(DEFAULT_GAME_STATE);

    // UI state
    const [activePlayer, setActivePlayer] = useState<PlayerKey>('surr');
    const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
    const [overlays, setOverlays] = useState<OverlayToggles>({
        grid: true, buffer: true, limits: true, capsules: true
    });

    // ── Bootstrap Babylon.js engine ──
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ge = new GameEngine(canvas);
        engineRef.current = ge;

        ge.setCursorTelemetryCallback(setCursor);
        ge.setGameStateCallback(setGameState);

        ge.initialize().catch(console.error);

        return () => {
            ge.dispose();
            engineRef.current = null;
        };
    }, []);

    // ── Player switching ──
    const handlePlayerSelect = useCallback((key: PlayerKey) => {
        setActivePlayer(key);
        engineRef.current?.setActivePlayer(key);
    }, []);

    // ── Camera switching ──
    const handleCameraSelect = useCallback((mode: CameraMode) => {
        setCameraMode(mode);
        const ge = engineRef.current;
        if (!ge) return;
        switch (mode) {
            case 'orbit': ge.setCameraOrbit(); break;
            case 'surr': ge.setCameraSurrTrack(); break;
            case 'topdown': ge.setCameraTopDown(); break;
        }
    }, []);

    // ── Overlay toggles ──
    const handleOverlayToggle = useCallback((key: keyof OverlayToggles) => {
        setOverlays(prev => {
            const next = { ...prev, [key]: !prev[key] };
            const ge = engineRef.current;
            if (ge) {
                switch (key) {
                    case 'grid': ge.toggleGridOverlay(next.grid); break;
                    case 'buffer': ge.toggleBufferOverlay(next.buffer); break;
                    case 'limits': ge.toggleLimitsOverlay(next.limits); break;
                    case 'capsules': ge.toggleDebugCapsules(next.capsules); break;
                }
            }
            return next;
        });
    }, []);

    // ── Formatting helpers ──
    const fmtCoord = (v: number, unit: string) => isNaN(v) ? '--' : `${v.toFixed(2)}${unit}`;

    // ── Render ──
    return (
        <div id="app">
            {/* Background glow orbs */}
            <div className="glow-orb orb-1" />
            <div className="glow-orb orb-2" />
            <div className="glow-orb orb-3" />

            {/* ═══ TOP HEADER ═══ */}
            <header className="app-header">
                <div className="header-title">
                    <h1>WANJH WATI</h1>
                    <span className="cultural-subtitle">
                        3D Digital Preservation of Sindh's Traditional Sport
                    </span>
                </div>
                <div className="header-status">
                    <span className="status-badge phase-badge">
                        Phase: <strong id="game-phase">{gameState.phase}</strong>
                    </span>
                    <span className="status-badge score-badge">
                        Score:{' '}
                        <strong
                            id="game-score"
                            style={gameState.scoreColor ? { color: gameState.scoreColor } : undefined}
                        >
                            {gameState.score}
                        </strong>
                    </span>
                </div>
            </header>

            {/* ═══ MAIN BODY ═══ */}
            <main className="app-body">
                {/* ─── LEFT SIDEBAR ─── */}
                <section className="sidebar glass-panel" id="left-sidebar">
                    {/* Timer */}
                    <div className="sidebar-section">
                        <h2><span className="icon">⏱️</span> Inning Progress</h2>
                        <div className="timer-container">
                            <div className="timer-value" id="game-timer">{gameState.timerDisplay}</div>
                            <div className="timer-bar-bg">
                                <div
                                    className="timer-bar-fill"
                                    id="timer-fill"
                                    style={{ width: `${gameState.timerPercent}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Telemetry */}
                    <div className="sidebar-section">
                        <h2><span className="icon">📊</span> Court Telemetry</h2>
                        <div className="telemetry-grid">
                            <TelemetryItem label="Cursor (Metric)" value={`X: ${fmtCoord(cursor.xM, 'm')}, Z: ${fmtCoord(cursor.zM, 'm')}`} />
                            <TelemetryItem label="Cursor (Imperial)" value={`X: ${fmtCoord(cursor.xFt, 'ft')}, Z: ${fmtCoord(cursor.zFt, 'ft')}`} />
                            <TelemetryItem label="Active Chamber" value={cursor.chamberLabel} highlight={cursor.isInChamber} />
                            <TelemetryItem label="Closest Trench" value={cursor.trenchLabel} />
                        </div>
                    </div>

                    {/* Visual Overlays */}
                    <div className="sidebar-section">
                        <h2><span className="icon">⚙️</span> Visual Overlays</h2>
                        <div className="control-group">
                            {OVERLAY_ITEMS.map(item => (
                                <label key={item.key} className="control-checkbox">
                                    <input
                                        type="checkbox"
                                        id={`toggle-${item.key}`}
                                        checked={overlays[item.key]}
                                        onChange={() => handleOverlayToggle(item.key)}
                                    />
                                    <span className="checkmark" />
                                    {item.label}
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Player selector */}
                    <div className="sidebar-section">
                        <h2><span className="icon">🎮</span> Keyboard Controller</h2>
                        <p className="sidebar-hint">
                            Select a character, then use <strong>WASD / Arrow Keys</strong> to inject velocity and test constraints:
                        </p>
                        <div className="button-group">
                            {PLAYER_OPTIONS.map(opt => (
                                <button
                                    key={opt.key}
                                    id={`btn-ctrl-${opt.key}`}
                                    className={`btn${activePlayer === opt.key ? ' active' : ''}`}
                                    onClick={() => handlePlayerSelect(opt.key)}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Camera selector */}
                    <div className="sidebar-section">
                        <h2><span className="icon">🎥</span> Viewport Camera</h2>
                        <div className="button-group">
                            {CAMERA_OPTIONS.map(opt => (
                                <button
                                    key={opt.mode}
                                    id={`btn-cam-${opt.mode}`}
                                    className={`btn${cameraMode === opt.mode ? ' active' : ''}`}
                                    onClick={() => handleCameraSelect(opt.mode)}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ─── 3D VIEWPORT ─── */}
                <section className="canvas-container glass-panel">
                    <canvas ref={canvasRef} id="renderCanvas" />
                    <div className="canvas-overlay-tip">
                        <span>💡 Drag to Rotate Camera • Scroll to Zoom • Hover court to see logical coordinates</span>
                    </div>
                </section>
            </main>

            {/* ═══ FOOTER ═══ */}
            <footer className="app-footer">
                <p>
                    Court: 109' 1" (33.25m) × 29' 1" (8.86m). Patis width: 13" (0.33m).
                    Spacing interval: 11.08 ft (3.38m). Origin (0,0,0) at Kapalpati &amp; Surpati center.
                </p>
            </footer>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

const TelemetryItem: React.FC<{ label: string; value: string; highlight?: boolean }> = ({ label, value, highlight }) => (
    <div className="telemetry-item">
        <span className="tel-label">{label}</span>
        <span className={`tel-value${highlight ? ' highlight' : ''}`}>{value}</span>
    </div>
);

export default GameHud;
