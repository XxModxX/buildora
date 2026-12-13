import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ChevronLeft,
  Eye,
  Minus,
  Plus,
  ShieldCheck,
  Sofa,
  Sparkles,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Blueprint3DModal } from '../components/Blueprint3DModal';
import { BlueprintCanvas2D } from '../components/BlueprintCanvas2D';
import { getRegionRuleSet } from '../data/regions';
import { evaluateCompliance } from '../engine/complianceEngine';
import { refineFloorplanWithAI } from '../engine/layoutGenerator';
import type {
  BlueprintProject,
  MeasurementUnit,
  Room,
  RoomType,
} from '../types/blueprint';
import { formatArea, roundHalf } from '../utils/units';

interface EditingStudioScreenProps {
  project: BlueprintProject;
  unit: MeasurementUnit;
  onBack: () => void;
  onUpdateProject: (updated: BlueprintProject) => void;
  onOpenCheckup: () => void;
  onToast: (msg: string) => void;
}

const QUICK_ADD_ROOMS: { label: string; type: RoomType; w: number; h: number }[] = [
  { label: 'Bedroom', type: 'bedroom', w: 4, h: 3.5 },
  { label: 'Majlis', type: 'majlis', w: 5, h: 4 },
  { label: 'Kitchen', type: 'kitchen', w: 3.5, h: 3 },
  { label: 'Bathroom', type: 'bathroom', w: 2.5, h: 2 },
  { label: 'Shop', type: 'retail', w: 4.5, h: 4 },
];

export function EditingStudioScreen({
  project,
  unit,
  onBack,
  onUpdateProject,
  onOpenCheckup,
  onToast,
}: EditingStudioScreenProps) {
  const [activeFloor, setActiveFloor] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showSetbacks, setShowSetbacks] = useState(true);
  const [showFurniture, setShowFurniture] = useState(true);
  const [show3D, setShow3D] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [history, setHistory] = useState<BlueprintProject[]>([]);

  const compliance = useMemo(() => evaluateCompliance(project), [project]);
  const rules = getRegionRuleSet(project.regionId);
  const selectedRoom = project.rooms.find((r) => r.id === selectedRoomId) ?? null;

  const commitChange = (next: BlueprintProject) => {
    setHistory((prev) => [...prev.slice(-14), project]);
    onUpdateProject(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    onUpdateProject(prev);
    onToast('Reverted last edit');
  };

  const handleRoomPatch = (roomId: string, patch: Partial<Room>) => {
    const rooms = project.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r));
    onUpdateProject({
      ...project,
      rooms,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleAddRoom = (preset: { label: string; type: RoomType; w: number; h: number }) => {
    const newRoom: Room = {
      id: `rm-${Date.now().toString(36)}`,
      label: preset.label,
      type: preset.type,
      floor: activeFloor,
      x: roundHalf(rules.setbacks.sideM),
      y: roundHalf(rules.setbacks.rearM),
      width: preset.w,
      height: preset.h,
      doorWall: 'bottom',
    };
    commitChange({
      ...project,
      rooms: [...project.rooms, newRoom],
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setSelectedRoomId(newRoom.id);
    setShowAddMenu(false);
    onToast(`Added ${preset.label} — drag to position`);
  };

  const handleDeleteRoom = (roomId: string) => {
    commitChange({
      ...project,
      rooms: project.rooms.filter((r) => r.id !== roomId),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setSelectedRoomId(null);
    onToast('Removed room from blueprint');
  };

  const handleAIRefine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    const { project: next, summary } = refineFloorplanWithAI(project, aiPrompt, activeFloor);
    commitChange(next);
    setAiPrompt('');
    onToast(summary);
  };

  const floorIndices = Array.from({ length: Math.max(1, project.plot.floors) }, (_, i) => i);

  return (
    <div className="studio-layout">
      {/* Top Studio Header */}
      <header className="top-bar">
        <div className="top-bar-left">
          <button
            id="btn-studio-back"
            type="button"
            className="icon-btn"
            aria-label="Back to home"
            onClick={onBack}
          >
            <ChevronLeft size={19} />
          </button>
        </div>

        <h1 className="top-bar-title">{project.name}</h1>

        <div className="top-bar-right">
          <button
            id="btn-studio-score"
            type="button"
            className={`badge ${compliance.passed ? 'badge-pass' : 'badge-err'}`}
            style={{ cursor: 'pointer', padding: '5px 9px' }}
            onClick={onOpenCheckup}
          >
            {compliance.passed ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
            <span>{compliance.score}%</span>
          </button>
        </div>
      </header>

      <div className="studio-workspace">
        {/* Interactive 2D Drafting Area */}
        <div className="studio-canvas-area">
          <div className="studio-toolbar">
            {/* Floor Switcher */}
            <div className="tool-group">
              {floorIndices.map((fl) => (
                <button
                  key={fl}
                  type="button"
                  className={`tool-btn ${activeFloor === fl ? 'active' : ''}`}
                  onClick={() => {
                    setActiveFloor(fl);
                    setSelectedRoomId(null);
                  }}
                >
                  {fl === 0 ? 'GF' : `${fl}F`}
                </button>
              ))}
            </div>

            {/* CAD Controls */}
            <div className="tool-group">
              <button
                id="btn-add-room-menu"
                type="button"
                className={`tool-btn ${showAddMenu ? 'active' : ''}`}
                onClick={() => setShowAddMenu((v) => !v)}
                title="Add Room"
              >
                <Plus size={13} />
                <span>Room</span>
              </button>
              <button
                type="button"
                className={`tool-btn ${showSetbacks ? 'active' : ''}`}
                onClick={() => setShowSetbacks((v) => !v)}
                title="Toggle Code Setbacks"
              >
                <ShieldCheck size={13} />
              </button>
              <button
                type="button"
                className={`tool-btn ${showFurniture ? 'active' : ''}`}
                onClick={() => setShowFurniture((v) => !v)}
                title="Toggle Architectural Furniture"
              >
                <Sofa size={13} />
              </button>
              <button
                type="button"
                className="tool-btn"
                disabled={history.length === 0}
                onClick={handleUndo}
                title="Undo"
              >
                <Undo2 size={13} />
              </button>
              <button
                type="button"
                className="tool-btn"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                title="Zoom Out"
              >
                <ZoomOut size={13} />
              </button>
              <button
                type="button"
                className="tool-btn"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                title="Zoom In"
              >
                <ZoomIn size={13} />
              </button>
            </div>
          </div>

          {/* Quick Add Room Strip */}
          {showAddMenu && (
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: '7px 12px',
                background: 'rgba(11, 51, 82, 0.95)',
                borderBottom: '1px solid var(--bp-line)',
                overflowX: 'auto',
              }}
            >
              {QUICK_ADD_ROOMS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleAddRoom(preset)}
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          )}

          {/* 2D Interactive SVG Canvas */}
          <BlueprintCanvas2D
            project={project}
            activeFloor={activeFloor}
            selectedRoomId={selectedRoomId}
            violations={compliance.violations}
            unit={unit}
            zoom={zoom}
            showSetbacks={showSetbacks}
            showFurniture={showFurniture}
            onSelectRoom={setSelectedRoomId}
            onUpdateRoom={handleRoomPatch}
          />
        </div>

        {/* Bottom / Side Studio Inspector & Primary Actions */}
        <aside className="studio-panel">
          {selectedRoom ? (
            <div className="surface-card" style={{ padding: 11 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--bp-ice)' }}>
                  Editing: {selectedRoom.label} ({formatArea(selectedRoom.width * selectedRoom.height, unit)})
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 28, height: 28, color: 'var(--status-err)' }}
                  aria-label="Delete room"
                  onClick={() => handleDeleteRoom(selectedRoom.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="spec-grid" style={{ marginBottom: 8 }}>
                <div className="stepper-box">
                  <span className="stepper-label">W (m)</span>
                  <div className="stepper-controls">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() =>
                        handleRoomPatch(selectedRoom.id, {
                          width: roundHalf(Math.max(1.5, selectedRoom.width - 0.5)),
                        })
                      }
                    >
                      <Minus size={11} />
                    </button>
                    <span className="stepper-val">{selectedRoom.width.toFixed(1)}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() =>
                        handleRoomPatch(selectedRoom.id, {
                          width: roundHalf(
                            Math.min(project.plot.widthM - selectedRoom.x, selectedRoom.width + 0.5)
                          ),
                        })
                      }
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>

                <div className="stepper-box">
                  <span className="stepper-label">L (m)</span>
                  <div className="stepper-controls">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() =>
                        handleRoomPatch(selectedRoom.id, {
                          height: roundHalf(Math.max(1.5, selectedRoom.height - 0.5)),
                        })
                      }
                    >
                      <Minus size={11} />
                    </button>
                    <span className="stepper-val">{selectedRoom.height.toFixed(1)}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() =>
                        handleRoomPatch(selectedRoom.id, {
                          height: roundHalf(
                            Math.min(project.plot.lengthM - selectedRoom.y, selectedRoom.height + 0.5)
                          ),
                        })
                      }
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="text"
                  className="input input-dark"
                  style={{ padding: '6px 9px', fontSize: 12 }}
                  value={selectedRoom.label}
                  onChange={(e) => handleRoomPatch(selectedRoom.id, { label: e.target.value })}
                />
                <select
                  className="select"
                  style={{ width: 96, padding: '6px 8px', fontSize: 12 }}
                  value={selectedRoom.doorWall}
                  onChange={(e) =>
                    handleRoomPatch(selectedRoom.id, {
                      doorWall: e.target.value as Room['doorWall'],
                    })
                  }
                >
                  <option value="bottom">Door: S</option>
                  <option value="top">Door: N</option>
                  <option value="left">Door: W</option>
                  <option value="right">Door: E</option>
                </select>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAIRefine} style={{ display: 'flex', gap: 7 }}>
              <input
                id="studio-ai-prompt"
                type="text"
                className="input input-dark"
                style={{ padding: '9px 11px', fontSize: 12.5 }}
                placeholder='AI Refine: "Add Majlis", "Bigger living"...'
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
              />
              <button
                id="btn-studio-ai-apply"
                type="submit"
                className="btn btn-ghost btn-sm"
                style={{ flexShrink: 0 }}
              >
                <Sparkles size={14} />
                <span>Refine</span>
              </button>
            </form>
          )}

          {/* Live Code Summary Line */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11.5,
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              {rules.codePrefix} · {formatArea(compliance.builtUpAreaSqm, unit)} built-up ·{' '}
              {(compliance.builtUpRatio * 100).toFixed(0)}% coverage
            </span>
            <span style={{ color: compliance.passed ? 'var(--status-pass)' : 'var(--status-err)', fontWeight: 600 }}>
              {compliance.violations.length === 0
                ? 'Zero Violations'
                : `${compliance.violations.length} Alert(s)`}
            </span>
          </div>

          {/* Primary Figma Action Buttons: Generate AR AI Model + Check */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
            <button
              id="btn-generate-ar-model"
              type="button"
              className="btn btn-white"
              onClick={() => setShow3D(true)}
            >
              <Box size={16} />
              <span>Generate AR AI Model</span>
            </button>

            <button
              id="btn-check-compliance"
              type="button"
              className="btn btn-primary btn-pill"
              style={{ padding: '11px 22px' }}
              onClick={onOpenCheckup}
            >
              <Eye size={15} />
              <span>Check</span>
            </button>
          </div>
        </aside>
      </div>

      {/* 3D / AR Model Modal */}
      {show3D && (
        <Blueprint3DModal
          project={project}
          unit={unit}
          onClose={() => setShow3D(false)}
        />
      )}
    </div>
  );
}
