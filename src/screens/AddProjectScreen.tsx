import { useState } from 'react';
import { ChevronLeft, Landmark, Minus, Plus, Sparkles } from 'lucide-react';
import { BlueprintThumbnail } from '../components/BlueprintThumbnail';
import { getRegionRuleSet, REGION_LIST } from '../data/regions';
import { PROJECT_TEMPLATES, PROJECT_TYPES } from '../data/templates';
import { generateParametricBlueprint } from '../engine/layoutGenerator';
import type {
  BlueprintProject,
  MeasurementUnit,
  ProjectType,
  RegionCodeId,
  TemplateId,
} from '../types/blueprint';
import { formatArea } from '../utils/units';

interface AddProjectScreenProps {
  defaultRegionId: RegionCodeId;
  unit: MeasurementUnit;
  onBack: () => void;
  onProjectCreated: (project: BlueprintProject) => void;
}

export function AddProjectScreen({
  defaultRegionId,
  unit,
  onBack,
  onProjectCreated,
}: AddProjectScreenProps) {
  const [templateId, setTemplateId] = useState<TemplateId>('house');
  const [regionId, setRegionId] = useState<RegionCodeId>(defaultRegionId);
  const [projectType, setProjectType] = useState<ProjectType>('Residential Villa');
  const [projectName, setProjectName] = useState('');
  const [plotWidth, setPlotWidth] = useState(20);
  const [plotLength, setPlotLength] = useState(24);
  const [isCornerPlot, setIsCornerPlot] = useState(false);
  const [floors, setFloors] = useState(2);
  const [bedrooms, setBedrooms] = useState(3);
  const [bathrooms, setBathrooms] = useState(3);
  const [retailUnits, setRetailUnits] = useState(3);
  const [includeMajlis, setIncludeMajlis] = useState(true);
  const [includeKitchen, setIncludeKitchen] = useState(true);
  const [parkingSlots, setParkingSlots] = useState(2);
  const [customSpecs, setCustomSpecs] = useState('');

  const activeRegion = getRegionRuleSet(regionId);
  const isCommercial =
    projectType === 'Commercial Retail' ||
    projectType === 'Office Space' ||
    templateId === 'retail-shop';

  const handleSelectTemplate = (id: TemplateId) => {
    setTemplateId(id);
    const tpl = PROJECT_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setProjectType(tpl.defaultProjectType);
    setPlotWidth(tpl.defaultPlot.widthM);
    setPlotLength(tpl.defaultPlot.lengthM);
    setFloors(tpl.defaultPlot.floors);
    setParkingSlots(tpl.defaultPlot.parkingSlots);
    setBedrooms(tpl.defaultCounts.bedrooms);
    setBathrooms(tpl.defaultCounts.bathrooms);
    setIncludeMajlis(tpl.defaultCounts.includeMajlis);
    setIncludeKitchen(tpl.defaultCounts.includeKitchen);
    setRetailUnits(tpl.defaultCounts.retailUnits);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const project = generateParametricBlueprint({
      name: projectName.trim() || `${activeRegion.country} ${projectType}`,
      regionId,
      projectType,
      templateId,
      plot: {
        widthM: Math.max(10, Math.min(50, plotWidth)),
        lengthM: Math.max(10, Math.min(60, plotLength)),
        isCornerPlot,
        floors,
        parkingSlots,
      },
      bedrooms,
      bathrooms,
      includeMajlis,
      includeKitchen,
      retailUnits,
      customSpecs,
    });
    onProjectCreated(project);
  };

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-left">
          <button
            id="btn-new-back"
            type="button"
            className="icon-btn"
            aria-label="Back to home"
            onClick={onBack}
          >
            <ChevronLeft size={19} />
          </button>
        </div>
        <h1 className="top-bar-title">New Project</h1>
        <div className="top-bar-right" />
      </header>

      <main className="screen-body">
        <form onSubmit={handleGenerate}>
          {/* Templates Grid matching Figma (with corrected labels + Villa & Retail Shop) */}
          <div className="section-header" style={{ marginBottom: 4 }}>
            <h2 className="section-title">Templates</h2>
            <span className="section-subtitle">Start with a blueprint</span>
          </div>
          <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
            Select a space archetype to pre-load code-compliant architectural dimensions.
          </p>

          <div className="template-grid">
            {PROJECT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                id={`tpl-${tpl.id}`}
                type="button"
                className={`template-card ${templateId === tpl.id ? 'selected' : ''}`}
                onClick={() => handleSelectTemplate(tpl.id)}
              >
                <div className="template-preview">
                  <BlueprintThumbnail templateId={tpl.id} />
                </div>
                <span className="template-label">{tpl.label}</span>
              </button>
            ))}
          </div>

          {/* Region & Building Code */}
          <div className="field-group">
            <label className="field-label" htmlFor="proj-region">
              <span>Region &amp; Building Code</span>
              <span className="field-hint">Oman + Global</span>
            </label>
            <select
              id="proj-region"
              className="select"
              value={regionId}
              onChange={(e) => setRegionId(e.target.value as RegionCodeId)}
            >
              {REGION_LIST.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.country} — {r.codeName}
                </option>
              ))}
            </select>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                color: 'var(--bp-ice)',
                marginTop: 2,
              }}
            >
              <Landmark size={12} />
              <span>
                Setbacks: {activeRegion.setbacks.frontM}m front · {activeRegion.setbacks.sideM}m side ·{' '}
                {activeRegion.setbacks.rearM}m rear | Max{' '}
                {Math.round(
                  (isCommercial
                    ? activeRegion.maxBuiltUpRatioCommercial
                    : activeRegion.maxBuiltUpRatioResidential) * 100
                )}
                % coverage
              </span>
            </div>
          </div>

          {/* Project Type */}
          <div className="field-group">
            <label className="field-label" htmlFor="proj-type">
              Project Type
            </label>
            <select
              id="proj-type"
              className="select"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType)}
            >
              {PROJECT_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>

          {/* Structured Plot & Program Specs */}
          <div className="field-group">
            <div className="field-label">
              <span>Land Plot Dimensions (Krooki)</span>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--status-pass)' }}>
                {formatArea(plotWidth * plotLength, unit)}
              </span>
            </div>
            <div className="spec-grid">
              <div className="stepper-box">
                <span className="stepper-label">Width (m)</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setPlotWidth((v) => Math.max(10, v - 2))}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="stepper-val">{plotWidth}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setPlotWidth((v) => Math.min(44, v + 2))}
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
              <div className="stepper-box">
                <span className="stepper-label">Length (m)</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setPlotLength((v) => Math.max(10, v - 2))}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="stepper-val">{plotLength}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setPlotLength((v) => Math.min(50, v + 2))}
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
            </div>

            <div className="spec-grid">
              <div className="stepper-box">
                <span className="stepper-label">Floors</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setFloors((v) => Math.max(1, v - 1))}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="stepper-val">{floors}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setFloors((v) => Math.min(5, v + 1))}
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>

              <div className="stepper-box">
                <span className="stepper-label">Parking Bays</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setParkingSlots((v) => Math.max(0, v - 1))}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="stepper-val">{parkingSlots}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setParkingSlots((v) => Math.min(12, v + 1))}
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>

              {isCommercial ? (
                <div className="stepper-box">
                  <span className="stepper-label">Retail Units</span>
                  <div className="stepper-controls">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setRetailUnits((v) => Math.max(1, v - 1))}
                    >
                      <Minus size={12} />
                    </button>
                    <span className="stepper-val">{retailUnits}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setRetailUnits((v) => Math.min(6, v + 1))}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="stepper-box">
                  <span className="stepper-label">Bedrooms</span>
                  <div className="stepper-controls">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setBedrooms((v) => Math.max(0, v - 1))}
                    >
                      <Minus size={12} />
                    </button>
                    <span className="stepper-val">{bedrooms}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setBedrooms((v) => Math.min(7, v + 1))}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              )}

              <div className="stepper-box">
                <span className="stepper-label">Bathrooms</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setBathrooms((v) => Math.max(1, v - 1))}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="stepper-val">{bathrooms}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setBathrooms((v) => Math.min(6, v + 1))}
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
            </div>

            {/* Feature Toggles */}
            <div className="pill-row">
              {!isCommercial && (
                <>
                  <button
                    type="button"
                    className={`pill-tab ${includeMajlis ? 'active' : ''}`}
                    onClick={() => setIncludeMajlis((v) => !v)}
                  >
                    + Guest Majlis
                  </button>
                  <button
                    type="button"
                    className={`pill-tab ${includeKitchen ? 'active' : ''}`}
                    onClick={() => setIncludeKitchen((v) => !v)}
                  >
                    + Kitchen
                  </button>
                </>
              )}
              <button
                type="button"
                className={`pill-tab ${isCornerPlot ? 'active' : ''}`}
                onClick={() => setIsCornerPlot((v) => !v)}
              >
                Corner Plot
              </button>
            </div>
          </div>

          {/* Project Specs (AI Custom Notes) */}
          <div className="field-group">
            <label className="field-label" htmlFor="proj-specs">
              <span>Project Specs (AI Prompt)</span>
              <span className="field-hint">Optional</span>
            </label>
            <textarea
              id="proj-specs"
              className="textarea"
              placeholder="e.g. Large Majlis near entrance, add home study office, utility storage room..."
              value={customSpecs}
              onChange={(e) => setCustomSpecs(e.target.value)}
            />
          </div>

          {/* Project Name */}
          <div className="field-group">
            <label className="field-label" htmlFor="proj-name">
              Project Name
            </label>
            <input
              id="proj-name"
              type="text"
              className="input"
              placeholder="e.g. Al Hail Family Villa or Qurum Shops"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>

          {/* Primary Submit CTA (fixed gap from Figma!) */}
          <button
            id="btn-generate-blueprint"
            type="submit"
            className="btn btn-primary btn-full"
            style={{ padding: '13px 18px', marginTop: 4 }}
          >
            <Sparkles size={17} />
            <span>Generate AI Blueprint</span>
          </button>
        </form>
      </main>
    </>
  );
}
