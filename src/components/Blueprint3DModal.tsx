import { useState } from 'react';
import { Eye, Layers, RotateCw, Sun, X } from 'lucide-react';
import type { BlueprintProject, MeasurementUnit } from '../types/blueprint';
import { formatArea } from '../utils/units';

interface Blueprint3DModalProps {
  project: BlueprintProject;
  unit: MeasurementUnit;
  onClose: () => void;
}

/**
 * Interactive Isometric / Axonometric 3D & AR Model Preview.
 * Renders real extruded architectural rooms per floor with drag-to-orbit rotation.
 */
export function Blueprint3DModal({ project, unit, onClose }: Blueprint3DModalProps) {
  const [angleDeg, setAngleDeg] = useState(38);
  const [tilt, setTilt] = useState(0.56);
  const [arMode, setArMode] = useState(true);
  const [showAllFloors, setShowAllFloors] = useState(true);
  const [dragStartX, setDragStartX] = useState<number | null>(null);

  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const cx = project.plot.widthM / 2;
  const cy = project.plot.lengthM / 2;
  const scale = 13.5;

  const projectPoint = (x: number, y: number, z: number): [number, number] => {
    const dx = x - cx;
    const dy = y - cy;
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return [260 + rx * scale, 215 + ry * scale * tilt - z * scale * 0.92];
  };

  const toPoints = (pts: [number, number][]) =>
    pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  const plotPts = toPoints([
    projectPoint(0, 0, 0),
    projectPoint(project.plot.widthM, 0, 0),
    projectPoint(project.plot.widthM, project.plot.lengthM, 0),
    projectPoint(0, project.plot.lengthM, 0),
  ]);

  const roomsToRender = project.rooms
    .filter((r) => (showAllFloors ? true : r.floor === 0))
    .map((rm) => {
      const z0 = rm.floor * 3.1;
      const z1 = z0 + 2.65;
      // Depth sorting key (back-to-front painter's algorithm)
      const midX = rm.x + rm.width / 2 - cx;
      const midY = rm.y + rm.height / 2 - cy;
      const depth = midX * sin + midY * cos + rm.floor * 28;
      return { rm, z0, z1, depth };
    })
    .sort((a, b) => a.depth - b.depth);

  const totalSqm = project.rooms.reduce((s, r) => s + r.width * r.height, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Eye size={17} color="var(--bp-ice)" />
            <span className="top-bar-title">AR AI 3D Model — {project.name}</span>
          </div>
          <button
            id="btn-close-3d"
            type="button"
            className="icon-btn"
            aria-label="Close 3D model"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {/* Interactive 3D Viewport */}
        <div
          style={{
            position: 'relative',
            background: arMode
              ? 'radial-gradient(circle at 50% 42%, #13507d 0%, #072238 100%)'
              : 'linear-gradient(180deg, #dcecf8 0%, #bfd6e8 100%)',
            height: 360,
            cursor: dragStartX !== null ? 'grabbing' : 'grab',
            touchAction: 'none',
            userSelect: 'none',
          }}
          onPointerDown={(e) => {
            (e.currentTarget as Element).setPointerCapture(e.pointerId);
            setDragStartX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragStartX === null) return;
            const delta = e.clientX - dragStartX;
            setAngleDeg((a) => (a + delta * 0.65) % 360);
            setDragStartX(e.clientX);
          }}
          onPointerUp={() => setDragStartX(null)}
        >
          <svg viewBox="0 0 520 360" width="100%" height="100%" style={{ display: 'block' }}>
            {/* Ground Land Plot Base */}
            <polygon
              points={plotPts}
              fill={arMode ? 'rgba(110, 196, 255, 0.14)' : '#a9c2b2'}
              stroke={arMode ? '#6ec4ff' : '#3a5d48'}
              strokeWidth="1.6"
            />

            {/* Extruded 3D Rooms */}
            {roomsToRender.map(({ rm, z0, z1 }) => {
              const b0 = projectPoint(rm.x, rm.y, z0);
              const b1 = projectPoint(rm.x + rm.width, rm.y, z0);
              const b2 = projectPoint(rm.x + rm.width, rm.y + rm.height, z0);
              const b3 = projectPoint(rm.x, rm.y + rm.height, z0);

              const t0 = projectPoint(rm.x, rm.y, z1);
              const t1 = projectPoint(rm.x + rm.width, rm.y, z1);
              const t2 = projectPoint(rm.x + rm.width, rm.y + rm.height, z1);
              const t3 = projectPoint(rm.x, rm.y + rm.height, z1);

              const topCenter = projectPoint(
                rm.x + rm.width / 2,
                rm.y + rm.height / 2,
                z1
              );

              const wallA = arMode ? 'rgba(31, 118, 179, 0.78)' : '#e6edf3';
              const wallB = arMode ? 'rgba(18, 82, 128, 0.85)' : '#c7d6e3';
              const roofFill = arMode
                ? rm.floor === 0
                  ? 'rgba(197, 226, 246, 0.25)'
                  : 'rgba(45, 212, 150, 0.24)'
                : rm.floor === 0
                  ? '#f7fafc'
                  : '#edf4f9';
              const edgeStroke = arMode ? '#e6f5ff' : '#385772';

              return (
                <g key={rm.id}>
                  {/* 4 vertical wall faces */}
                  <polygon points={toPoints([b0, b1, t1, t0])} fill={wallB} stroke={edgeStroke} strokeWidth="0.9" />
                  <polygon points={toPoints([b1, b2, t2, t1])} fill={wallA} stroke={edgeStroke} strokeWidth="0.9" />
                  <polygon points={toPoints([b2, b3, t3, t2])} fill={wallB} stroke={edgeStroke} strokeWidth="0.9" />
                  <polygon points={toPoints([b3, b0, t0, t3])} fill={wallA} stroke={edgeStroke} strokeWidth="0.9" />
                  {/* Open Cutaway Top Rim */}
                  <polygon points={toPoints([t0, t1, t2, t3])} fill={roofFill} stroke={edgeStroke} strokeWidth="1.2" />
                  <text
                    x={topCenter[0]}
                    y={topCenter[1] + 3}
                    textAnchor="middle"
                    fill={arMode ? '#ffffff' : '#0b3352'}
                    stroke={arMode ? '#072238' : '#f7fafc'}
                    strokeWidth="2.2"
                    paintOrder="stroke"
                    fontSize={rm.width < 3.5 ? '7' : '8'}
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {rm.width < 3.5 && rm.label.length > 10 ? `${rm.label.slice(0, 9)}…` : rm.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Floating HUD info */}
          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: 12,
              right: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              pointerEvents: 'none',
            }}
          >
            <span className="badge badge-info" style={{ background: 'rgba(7, 30, 48, 0.85)' }}>
              Drag horizontally to orbit 360° ({Math.round(((angleDeg % 360) + 360) % 360)}°)
            </span>
            <span className="badge badge-pass" style={{ background: 'rgba(7, 30, 48, 0.85)' }}>
              {project.plot.floors}F · {formatArea(totalSqm, unit)}
            </span>
          </div>
        </div>

        {/* Controls Footer */}
        <div
          style={{
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            borderTop: '1px solid var(--bp-line)',
          }}
        >
          <div className="pill-row">
            <button
              type="button"
              className={`tool-btn ${arMode ? 'active' : ''}`}
              onClick={() => setArMode((v) => !v)}
            >
              <Sun size={13} />
              <span>{arMode ? 'AR Blueprint' : 'Daylight 3D'}</span>
            </button>
            <button
              type="button"
              className={`tool-btn ${showAllFloors ? 'active' : ''}`}
              onClick={() => setShowAllFloors((v) => !v)}
            >
              <Layers size={13} />
              <span>{showAllFloors ? 'All Floors' : 'Ground Only'}</span>
            </button>
            <button
              type="button"
              className="tool-btn"
              onClick={() => setAngleDeg((a) => (a + 45) % 360)}
            >
              <RotateCw size={13} />
              <span>Rotate 45°</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-secondary)' }}>
            <span>Tilt</span>
            <input
              type="range"
              min="0.35"
              max="0.78"
              step="0.02"
              value={tilt}
              onChange={(e) => setTilt(Number(e.target.value))}
              style={{ width: 74, accentColor: 'var(--bp-ice)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
