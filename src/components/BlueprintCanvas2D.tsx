import { useRef, useState } from 'react';
import { getRegionRuleSet } from '../data/regions';
import type {
  BlueprintProject,
  ComplianceViolation,
  MeasurementUnit,
  Room,
} from '../types/blueprint';
import { formatArea, formatLength, roundHalf } from '../utils/units';

interface BlueprintCanvas2DProps {
  project: BlueprintProject;
  activeFloor: number;
  selectedRoomId: string | null;
  violations: ComplianceViolation[];
  unit: MeasurementUnit;
  zoom: number;
  showSetbacks: boolean;
  showFurniture: boolean;
  onSelectRoom: (roomId: string | null) => void;
  onUpdateRoom: (roomId: string, patch: Partial<Room>) => void;
}

type DragState =
  | {
      mode: 'move' | 'resize';
      roomId: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | null;

function renderRoomFurniture(rm: Room) {
  const cx = rm.x + rm.width / 2;
  const cy = rm.y + rm.height / 2;
  const stroke = 'rgba(197, 226, 246, 0.42)';

  if (rm.type === 'bedroom' || rm.type === 'master-bedroom') {
    const bw = Math.min(rm.width * 0.48, 2.1);
    const bh = Math.min(rm.height * 0.46, 2.1);
    const bx = rm.x + (rm.width - bw) / 2;
    const by = rm.y + 0.45;
    return (
      <g pointerEvents="none" stroke={stroke} fill="none" strokeWidth="0.1">
        <rect x={bx} y={by} width={bw} height={bh} rx="0.15" />
        <line x1={bx} y1={by + 0.55} x2={bx + bw} y2={by + 0.55} />
        <rect x={bx + 0.18} y={by + 0.12} width={bw * 0.36} height={0.32} rx="0.08" />
        <rect x={bx + bw - 0.18 - bw * 0.36} y={by + 0.12} width={bw * 0.36} height={0.32} rx="0.08" />
      </g>
    );
  }

  if (rm.type === 'living' || rm.type === 'majlis') {
    const sw = Math.min(rm.width * 0.58, 3.2);
    const sh = Math.min(rm.height * 0.24, 1.0);
    return (
      <g pointerEvents="none" stroke={stroke} fill="none" strokeWidth="0.1">
        <rect x={cx - sw / 2} y={rm.y + 0.45} width={sw} height={sh} rx="0.18" />
        <rect x={cx - sw * 0.3} y={cy - 0.35} width={sw * 0.6} height={0.8} rx="0.1" />
        {rm.width > 4.2 && (
          <rect x={rm.x + 0.45} y={cy - 0.8} width={0.85} height={Math.min(2, rm.height * 0.4)} rx="0.16" />
        )}
      </g>
    );
  }

  if (rm.type === 'kitchen') {
    return (
      <g pointerEvents="none" stroke={stroke} fill="none" strokeWidth="0.1">
        <path
          d={`M ${rm.x + 0.25} ${rm.y + 0.85} L ${rm.x + rm.width - 0.85} ${rm.y + 0.85} L ${rm.x + rm.width - 0.85} ${rm.y + rm.height - 0.3}`}
        />
        <circle cx={rm.x + rm.width - 0.5} cy={rm.y + 1.4} r={0.2} />
        <circle cx={rm.x + rm.width - 0.5} cy={rm.y + 2.0} r={0.2} />
      </g>
    );
  }

  if (rm.type === 'bathroom') {
    return (
      <g pointerEvents="none" stroke={stroke} fill="none" strokeWidth="0.1">
        <rect x={rm.x + 0.25} y={rm.y + 0.25} width={Math.min(1.5, rm.width * 0.55)} height={0.75} rx="0.22" />
        <circle cx={rm.x + rm.width - 0.55} cy={rm.y + 0.65} r={0.26} />
      </g>
    );
  }

  if (rm.type === 'office' || rm.type === 'retail') {
    return (
      <g pointerEvents="none" stroke={stroke} fill="none" strokeWidth="0.1">
        <rect
          x={cx - Math.min(1.4, rm.width * 0.3)}
          y={cy - Math.min(0.6, rm.height * 0.16)}
          width={Math.min(2.8, rm.width * 0.6)}
          height={Math.min(1.2, rm.height * 0.32)}
          rx="0.12"
        />
        <circle cx={cx - 0.6} cy={cy - 0.85} r={0.18} />
        <circle cx={cx + 0.6} cy={cy - 0.85} r={0.18} />
      </g>
    );
  }

  return null;
}

function renderDoorArc(rm: Room) {
  const doorW = Math.min(1.0, Math.min(rm.width, rm.height) * 0.4);
  if (rm.doorWall === 'bottom') {
    const dx = rm.x + rm.width * 0.5 - doorW / 2;
    const dy = rm.y + rm.height;
    return (
      <g pointerEvents="none">
        <line x1={dx} y1={dy} x2={dx + doorW} y2={dy} stroke="#082e4c" strokeWidth="0.34" />
        <line x1={dx} y1={dy} x2={dx} y2={dy - doorW} stroke="#d9eefc" strokeWidth="0.11" />
        <path
          d={`M ${dx} ${dy - doorW} A ${doorW} ${doorW} 0 0 1 ${dx + doorW} ${dy}`}
          fill="none"
          stroke="rgba(217, 238, 252, 0.72)"
          strokeWidth="0.09"
          strokeDasharray="0.2 0.15"
        />
      </g>
    );
  }
  if (rm.doorWall === 'top') {
    const dx = rm.x + rm.width * 0.5 - doorW / 2;
    const dy = rm.y;
    return (
      <g pointerEvents="none">
        <line x1={dx} y1={dy} x2={dx + doorW} y2={dy} stroke="#082e4c" strokeWidth="0.34" />
        <line x1={dx} y1={dy} x2={dx} y2={dy + doorW} stroke="#d9eefc" strokeWidth="0.11" />
        <path
          d={`M ${dx} ${dy + doorW} A ${doorW} ${doorW} 0 0 0 ${dx + doorW} ${dy}`}
          fill="none"
          stroke="rgba(217, 238, 252, 0.72)"
          strokeWidth="0.09"
          strokeDasharray="0.2 0.15"
        />
      </g>
    );
  }
  if (rm.doorWall === 'left') {
    const dx = rm.x;
    const dy = rm.y + rm.height * 0.5 - doorW / 2;
    return (
      <g pointerEvents="none">
        <line x1={dx} y1={dy} x2={dx} y2={dy + doorW} stroke="#082e4c" strokeWidth="0.34" />
        <line x1={dx} y1={dy} x2={dx + doorW} y2={dy} stroke="#d9eefc" strokeWidth="0.11" />
        <path
          d={`M ${dx + doorW} ${dy} A ${doorW} ${doorW} 0 0 1 ${dx} ${dy + doorW}`}
          fill="none"
          stroke="rgba(217, 238, 252, 0.72)"
          strokeWidth="0.09"
          strokeDasharray="0.2 0.15"
        />
      </g>
    );
  }
  const dx = rm.x + rm.width;
  const dy = rm.y + rm.height * 0.5 - doorW / 2;
  return (
    <g pointerEvents="none">
      <line x1={dx} y1={dy} x2={dx} y2={dy + doorW} stroke="#082e4c" strokeWidth="0.34" />
      <line x1={dx} y1={dy} x2={dx - doorW} y2={dy} stroke="#d9eefc" strokeWidth="0.11" />
      <path
        d={`M ${dx - doorW} ${dy} A ${doorW} ${doorW} 0 0 0 ${dx} ${dy + doorW}`}
        fill="none"
        stroke="rgba(217, 238, 252, 0.72)"
        strokeWidth="0.09"
        strokeDasharray="0.2 0.15"
      />
    </g>
  );
}

export function BlueprintCanvas2D({
  project,
  activeFloor,
  selectedRoomId,
  violations,
  unit,
  zoom,
  showSetbacks,
  showFurniture,
  onSelectRoom,
  onUpdateRoom,
}: BlueprintCanvas2DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<DragState>(null);

  const rules = getRegionRuleSet(project.regionId);
  const floorRooms = project.rooms.filter((r) => r.floor === activeFloor);
  const violatingRoomIds = new Set(violations.map((v) => v.targetRoomId).filter(Boolean));

  const pad = 2.6;
  const viewW = project.plot.widthM + pad * 2;
  const viewH = project.plot.lengthM + pad * 2;

  const sideLeft = rules.setbacks.sideM;
  const sideRight = project.plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;
  const rearTop = rules.setbacks.rearM;
  const frontBottom = rules.setbacks.frontM;

  const clientToSvgDelta = (dxPx: number, dyPx: number) => {
    const svg = svgRef.current;
    if (!svg) return { dx: 0, dy: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = viewW / Math.max(1, rect.width);
    const scaleY = viewH / Math.max(1, rect.height);
    return { dx: dxPx * scaleX, dy: dyPx * scaleY };
  };

  const handlePointerDown = (
    e: React.PointerEvent,
    room: Room,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    onSelectRoom(room.id);
    setDrag({
      mode,
      roomId: room.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: room.x,
      origY: room.y,
      origW: room.width,
      origH: room.height,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const { dx, dy } = clientToSvgDelta(
      e.clientX - drag.startClientX,
      e.clientY - drag.startClientY
    );

    if (drag.mode === 'move') {
      const nextX = roundHalf(
        Math.max(0, Math.min(project.plot.widthM - drag.origW, drag.origX + dx))
      );
      const nextY = roundHalf(
        Math.max(0, Math.min(project.plot.lengthM - drag.origH, drag.origY + dy))
      );
      onUpdateRoom(drag.roomId, { x: nextX, y: nextY });
    } else {
      const nextW = roundHalf(
        Math.max(1.5, Math.min(project.plot.widthM - drag.origX, drag.origW + dx))
      );
      const nextH = roundHalf(
        Math.max(1.5, Math.min(project.plot.lengthM - drag.origY, drag.origH + dy))
      );
      onUpdateRoom(drag.roomId, { width: nextW, height: nextH });
    }
  };

  const handlePointerUp = () => {
    setDrag(null);
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'auto',
        padding: 10,
        touchAction: 'none',
        userSelect: 'none',
      }}
      onClick={() => onSelectRoom(null)}
    >
      <svg
        ref={svgRef}
        id="blueprint-svg-canvas"
        viewBox={`${-pad} ${-pad} ${viewW} ${viewH}`}
        style={{
          width: `${Math.round(100 * zoom)}%`,
          maxHeight: zoom <= 1 ? '100%' : 'none',
          height: 'auto',
          aspectRatio: `${viewW} / ${viewH}`,
          display: 'block',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <pattern id="bp-grid-1m" width="1" height="1" patternUnits="userSpaceOnUse">
            <path
              d="M 1 0 L 0 0 0 1"
              fill="none"
              stroke="rgba(197, 226, 246, 0.08)"
              strokeWidth="0.04"
            />
          </pattern>
          <pattern id="bp-grid-5m" width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="5" height="5" fill="url(#bp-grid-1m)" />
            <path
              d="M 5 0 L 0 0 0 5"
              fill="none"
              stroke="rgba(197, 226, 246, 0.16)"
              strokeWidth="0.06"
            />
          </pattern>
        </defs>

        {/* Drafting scale grid ONLY inside the architectural plot viewport */}
        <rect
          x={-pad}
          y={-pad}
          width={viewW}
          height={viewH}
          fill="url(#bp-grid-5m)"
        />

        {/* Land Plot Boundary */}
        <rect
          x={0}
          y={0}
          width={project.plot.widthM}
          height={project.plot.lengthM}
          fill="rgba(12, 57, 92, 0.45)"
          stroke="#d9eefc"
          strokeWidth="0.18"
        />

        {/* Plot Dimension Annotations */}
        <text
          x={project.plot.widthM / 2}
          y={-0.7}
          textAnchor="middle"
          fill="#b9d7ee"
          fontSize="0.82"
          fontFamily="JetBrains Mono, monospace"
        >
          {formatLength(project.plot.widthM, unit)} (REAR BOUNDARY)
        </text>
        <text
          x={project.plot.widthM / 2}
          y={project.plot.lengthM + 1.35}
          textAnchor="middle"
          fill="#6ec4ff"
          fontSize="0.82"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          STREET FRONTAGE · {formatLength(project.plot.widthM, unit)}
        </text>
        <text
          x={-1.05}
          y={project.plot.lengthM / 2}
          textAnchor="middle"
          fill="#b9d7ee"
          fontSize="0.78"
          fontFamily="JetBrains Mono, monospace"
          transform={`rotate(-90, -1.05, ${project.plot.lengthM / 2})`}
        >
          {formatLength(project.plot.lengthM, unit)}
        </text>

        {/* Mandatory Building Code Setback Envelope */}
        {showSetbacks && (
          <g pointerEvents="none">
            <rect
              x={sideLeft}
              y={rearTop}
              width={Math.max(1, project.plot.widthM - sideLeft - sideRight)}
              height={Math.max(1, project.plot.lengthM - rearTop - frontBottom)}
              fill="rgba(45, 212, 150, 0.05)"
              stroke="#2dd496"
              strokeWidth="0.14"
              strokeDasharray="0.5 0.35"
            />
            <text
              x={sideLeft + 0.35}
              y={rearTop + 0.85}
              fill="rgba(45, 212, 150, 0.85)"
              fontSize="0.62"
              fontFamily="JetBrains Mono, monospace"
            >
              LEGAL BUILDABLE ZONE ({rules.codePrefix})
            </text>
          </g>
        )}

        {/* Rooms Layer */}
        {floorRooms.map((rm) => {
          const isSelected = rm.id === selectedRoomId;
          const hasViolation = violatingRoomIds.has(rm.id);
          const strokeColor = hasViolation
            ? '#f46666'
            : isSelected
              ? '#6ec4ff'
              : '#f4f9fd';
          const fillColor = hasViolation
            ? 'rgba(244, 102, 102, 0.22)'
            : isSelected
              ? 'rgba(110, 196, 255, 0.24)'
              : 'rgba(17, 78, 122, 0.72)';

          return (
            <g
              key={rm.id}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => handlePointerDown(e, rm, 'move')}
              onClick={(e) => {
                e.stopPropagation();
                onSelectRoom(rm.id);
              }}
            >
              {/* Double-line architectural wall */}
              <rect
                x={rm.x}
                y={rm.y}
                width={rm.width}
                height={rm.height}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={isSelected ? '0.28' : '0.22'}
              />
              <rect
                x={rm.x + 0.16}
                y={rm.y + 0.16}
                width={Math.max(0.2, rm.width - 0.32)}
                height={Math.max(0.2, rm.height - 0.32)}
                fill="none"
                stroke={strokeColor}
                strokeOpacity="0.35"
                strokeWidth="0.06"
                pointerEvents="none"
              />

              {/* Architectural Furniture Silhouettes (only when room has comfortable clearance) */}
              {showFurniture && rm.width >= 2.8 && rm.height >= 2.8 && renderRoomFurniture(rm)}

              {/* Door Swing Arc */}
              {renderDoorArc(rm)}

              {/* Room Label & Exact Area (fitted cleanly inside room width with crisp halo) */}
              {(() => {
                const maxChars = Math.max(6, Math.floor((rm.width - 0.4) / 0.34));
                const displayLabel =
                  rm.label.length > maxChars
                    ? `${rm.label.slice(0, maxChars - 1)}…`
                    : rm.label;
                const labelSize = Math.min(
                  0.68,
                  Math.max(0.38, (rm.width - 0.5) / Math.max(5.5, displayLabel.length * 0.58))
                );
                const dimText = `${formatLength(rm.width, unit)}×${formatLength(rm.height, unit)}`;
                const dimSize = Math.min(0.48, Math.max(0.32, (rm.width - 0.5) / (dimText.length * 0.62)));

                return (
                  <g pointerEvents="none">
                    <text
                      x={rm.x + rm.width / 2}
                      y={rm.y + rm.height / 2 - 0.12}
                      textAnchor="middle"
                      fill="#ffffff"
                      stroke="#0a3556"
                      strokeWidth="0.28"
                      paintOrder="stroke"
                      fontSize={labelSize}
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {displayLabel}
                    </text>
                    <text
                      x={rm.x + rm.width / 2}
                      y={rm.y + rm.height / 2 + labelSize + 0.16}
                      textAnchor="middle"
                      fill={hasViolation ? '#ffd1d1' : '#d9eefc'}
                      stroke="#0a3556"
                      strokeWidth="0.22"
                      paintOrder="stroke"
                      fontSize={dimSize}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {dimText}
                    </text>
                    {rm.height >= 3.8 && rm.width >= 3.2 && (
                      <text
                        x={rm.x + rm.width / 2}
                        y={rm.y + rm.height / 2 + labelSize + dimSize + 0.42}
                        textAnchor="middle"
                        fill="rgba(217, 238, 252, 0.85)"
                        stroke="#0a3556"
                        strokeWidth="0.18"
                        paintOrder="stroke"
                        fontSize="0.4"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatArea(rm.width * rm.height, unit)}
                      </text>
                    )}
                  </g>
                );
              })()}

              {/* Direct Resize Handle when selected */}
              {isSelected && (
                <g
                  style={{ cursor: 'nwse-resize' }}
                  onPointerDown={(e) => handlePointerDown(e, rm, 'resize')}
                >
                  <rect
                    x={rm.x + rm.width - 0.42}
                    y={rm.y + rm.height - 0.42}
                    width="0.84"
                    height="0.84"
                    rx="0.14"
                    fill="#ffffff"
                    stroke="#0b3352"
                    strokeWidth="0.14"
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* North Compass Badge */}
        <g transform={`translate(${project.plot.widthM + 1.25}, 0.6)`} pointerEvents="none">
          <circle cx="0" cy="0" r="0.85" fill="rgba(7, 30, 48, 0.85)" stroke="#c5e2f6" strokeWidth="0.1" />
          <path d="M 0 -0.58 L 0.25 0.35 L 0 0.16 L -0.25 0.35 Z" fill="#6ec4ff" />
          <text
            x="0"
            y="1.55"
            textAnchor="middle"
            fill="#b9d7ee"
            fontSize="0.58"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            N
          </text>
        </g>
      </svg>
    </div>
  );
}
