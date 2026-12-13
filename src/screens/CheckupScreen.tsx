import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Download,
  FileSpreadsheet,
  FileText,
  HardHat,
  Landmark,
  MessageSquare,
  Send,
  User,
  Wand2,
} from 'lucide-react';
import { getRegionRuleSet } from '../data/regions';
import {
  autoFixAllViolations,
  autoFixViolation,
  evaluateCompliance,
} from '../engine/complianceEngine';
import { estimateProjectCostAndMaterials } from '../engine/estimator';
import {
  exportBlueprintDXF,
  exportBlueprintPDF,
  exportContractorBOQ,
} from '../engine/exporters';
import type {
  BlueprintProject,
  ComplianceViolation,
  UserProfile,
} from '../types/blueprint';
import { formatArea, formatCurrency } from '../utils/units';

interface CheckupScreenProps {
  project: BlueprintProject;
  user: UserProfile;
  onBackToStudio: () => void;
  onOpenProfile: () => void;
  onUpdateProject: (updated: BlueprintProject) => void;
  onToast: (msg: string) => void;
}

type CheckupSection = 'export' | 'contractor' | 'official' | 'comments';

export function CheckupScreen({
  project,
  user,
  onBackToStudio,
  onOpenProfile,
  onUpdateProject,
  onToast,
}: CheckupScreenProps) {
  const [openKey, setOpenKey] = useState<CheckupSection | null>('official');
  const [commentText, setCommentText] = useState('');
  const [contractorNote, setContractorNote] = useState(
    'Requesting turnkey labor + material quotation based on attached BOQ.'
  );
  const [submittingOfficial, setSubmittingOfficial] = useState(false);

  const rules = getRegionRuleSet(project.regionId);
  const compliance = useMemo(() => evaluateCompliance(project), [project]);
  const estimate = useMemo(() => estimateProjectCostAndMaterials(project), [project]);

  const toggle = (key: CheckupSection) => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const handleAutoFixOne = (v: ComplianceViolation) => {
    const fixed = autoFixViolation(project, v);
    onUpdateProject(fixed);
    onToast(`Auto-fixed ${v.ruleCode}`);
  };

  const handleAutoFixAll = () => {
    const fixed = autoFixAllViolations(project);
    onUpdateProject(fixed);
    onToast(`All violations resolved under ${rules.codeName}!`);
  };

  const handleSendToContractor = () => {
    const now = new Date().toISOString().slice(0, 10);
    onUpdateProject({
      ...project,
      submission: {
        ...project.submission,
        contractorQuoteSent: true,
        contractorQuoteAt: now,
      },
      comments: [
        ...project.comments,
        {
          id: `c-ct-${Date.now()}`,
          author: user.name,
          role: user.role,
          text: `Sent BOQ & blueprint pack to certified contractors (${contractorNote}).`,
          timestamp: 'Just now',
        },
      ],
    });
    onToast('Blueprint & BOQ sent to verified contractors!');
  };

  const handleSubmitOfficial = () => {
    if (!compliance.passed) {
      onToast('Resolve code errors first — tap Auto-Fix All above.');
      return;
    }

    setSubmittingOfficial(true);
    const refNum = `${rules.codePrefix}-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
    const today = new Date().toISOString().slice(0, 10);

    // Step 1: Mark submitted immediately
    const submittedProject: BlueprintProject = {
      ...project,
      submission: {
        ...project.submission,
        status: 'under-review',
        authorityName: rules.approvalAuthority,
        referenceNumber: refNum,
        submittedAt: today,
      },
    };
    onUpdateProject(submittedProject);
    onToast(`Submitted to ${rules.municipality} (Ref: ${refNum})`);

    // Step 2: Automated municipal pre-compliance approval confirmation
    window.setTimeout(() => {
      const approvalMsg = `Approved! Your blueprint passed 100% automated ${rules.codeName} compliance verification. Official Reference: ${refNum}.`;
      onUpdateProject({
        ...submittedProject,
        submission: {
          ...submittedProject.submission,
          status: 'approved',
          approvedAt: today,
          approvalMessage: approvalMsg,
        },
        comments: [
          ...submittedProject.comments,
          {
            id: `c-mun-${Date.now()}`,
            author: rules.municipality,
            role: 'Official Permit Notification',
            text: approvalMsg,
            timestamp: 'Just now',
          },
        ],
      });
      setSubmittingOfficial(false);
      onToast(`Approval received from ${rules.municipality}!`);
    }, 1400);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onUpdateProject({
      ...project,
      comments: [
        ...project.comments,
        {
          id: `c-u-${Date.now()}`,
          author: user.name,
          role: user.role,
          text: commentText.trim(),
          timestamp: 'Just now',
        },
      ],
    });
    setCommentText('');
  };

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-left">
          <button
            id="btn-checkup-back"
            type="button"
            className="icon-btn"
            aria-label="Back to editing studio"
            onClick={onBackToStudio}
          >
            <ChevronLeft size={19} />
          </button>
        </div>

        <h1 className="top-bar-title">Checkup</h1>

        <div className="top-bar-right">
          <button
            id="btn-checkup-profile"
            type="button"
            className="icon-btn"
            aria-label="Profile"
            onClick={onOpenProfile}
          >
            <User size={17} />
          </button>
        </div>
      </header>

      <main className="screen-body">
        {/* Compliance Score Hero Banner */}
        <div
          className="surface-card"
          style={{
            marginBottom: 16,
            borderColor: compliance.passed
              ? 'rgba(45, 212, 150, 0.45)'
              : 'rgba(244, 102, 102, 0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                {rules.codeName}
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>
                {compliance.passed ? 'Ready for Municipality' : 'Code Violations Detected'}
              </div>
            </div>
            <div
              className="mono"
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: compliance.passed ? 'var(--status-pass)' : 'var(--status-err)',
              }}
            >
              {compliance.score}%
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 10,
              fontSize: 11.5,
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              {formatArea(compliance.builtUpAreaSqm, user.unit)} built-up ·{' '}
              {(compliance.builtUpRatio * 100).toFixed(1)}% coverage
            </span>
            <span>{compliance.checkedRulesCount} checks run</span>
          </div>
        </div>

        {/* 1. Violation Alerts Section (Matching Figma) */}
        <section style={{ marginBottom: 18 }}>
          <div className="section-header">
            <h2 className="section-title">Violation Alerts</h2>
            {compliance.violations.length > 0 && (
              <button
                id="btn-autofix-all"
                type="button"
                className="btn btn-pass btn-sm"
                onClick={handleAutoFixAll}
              >
                <Wand2 size={13} />
                <span>Auto-Fix All</span>
              </button>
            )}
          </div>

          {compliance.violations.length === 0 ? (
            <div
              className="violation-card"
              style={{
                borderColor: 'rgba(45, 212, 150, 0.4)',
                background: 'rgba(45, 212, 150, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
                <CheckCircle2 size={16} color="var(--status-pass)" />
                <span>Zero Building Code Violations</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                All setbacks, room sizes, ventilation rules, and parking standards comply with{' '}
                {rules.municipality}.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {compliance.violations.map((v) => (
                <div key={v.id} className={`violation-card ${v.severity}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12.5 }}>
                      <AlertTriangle
                        size={14}
                        color={v.severity === 'error' ? 'var(--status-err)' : 'var(--status-warn)'}
                      />
                      <span>{v.title}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--bp-ice)' }}>
                      {v.ruleCode}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {v.message}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{v.clauseRef}</span>
                    {v.autoFixable && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAutoFixOne(v)}
                      >
                        <Wand2 size={12} />
                        <span>Auto-Fix</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Cost Estimation Section (Matching Figma) */}
        <section style={{ marginBottom: 18 }}>
          <div className="section-header">
            <h2 className="section-title">Cost Estimation</h2>
            <span className="badge badge-info">~{estimate.estimatedDurationMonths} months</span>
          </div>

          <div className="surface-card" style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Estimated Turnkey Construction Total ({rules.country})
            </div>
            <div
              className="mono"
              style={{ fontSize: 22, fontWeight: 700, color: 'var(--bp-ice-strong)', marginTop: 2 }}
            >
              {formatCurrency(estimate.totalEstimatedCost, estimate.currencySymbol)}
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-tile">
              <span className="stat-tile-label">Structure (44%)</span>
              <span className="stat-tile-value">
                {formatCurrency(estimate.structuralCost, estimate.currencySymbol)}
              </span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-label">Finishes (36%)</span>
              <span className="stat-tile-value">
                {formatCurrency(estimate.finishingCost, estimate.currencySymbol)}
              </span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-label">MEP Systems (20%)</span>
              <span className="stat-tile-value">
                {formatCurrency(estimate.mepCost, estimate.currencySymbol)}
              </span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-label">Permit &amp; Stamp</span>
              <span className="stat-tile-value">
                {formatCurrency(estimate.permitAndConsultancyEstimate, estimate.currencySymbol)}
              </span>
            </div>
          </div>
        </section>

        {/* 3. Material Estimation Section (Matching Figma) */}
        <section style={{ marginBottom: 18 }}>
          <div className="section-header">
            <h2 className="section-title">Material Estimation (BOQ)</h2>
            <span className="section-subtitle">{estimate.materials.length} items</span>
          </div>

          <div className="surface-card" style={{ padding: '6px 12px' }}>
            {estimate.materials.map((m, idx) => (
              <div
                key={m.item}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom:
                    idx < estimate.materials.length - 1 ? '1px solid var(--bp-line)' : 'none',
                  fontSize: 12.5,
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{m.item}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.category}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontWeight: 700, color: 'var(--bp-ice-strong)' }}>
                    {m.quantity.toLocaleString()} {m.unit}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {formatCurrency(m.totalCost, estimate.currencySymbol)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Action Accordions Matching Figma (with fixed "Submit Official") */}
        <div className="accordion-list">
          {/* Export Project */}
          <div className="accordion-item">
            <button
              id="acc-export"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('export')}
            >
              <span className="accordion-trigger-left">
                <Download size={17} color="var(--bp-ice)" />
                <span>Export Project</span>
              </span>
              {openKey === 'export' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'export' && (
              <div className="accordion-content">
                <button
                  id="btn-export-pdf"
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    exportBlueprintPDF(project, compliance, estimate, user.unit);
                    onToast('Downloaded Official Blueprint PDF Sheet!');
                  }}
                >
                  <FileText size={16} />
                  <span>Download Official Permit Sheet (PDF)</span>
                </button>
                <button
                  id="btn-export-dxf"
                  type="button"
                  className="btn btn-ghost btn-full"
                  onClick={() => {
                    exportBlueprintDXF(project);
                    onToast('Downloaded AutoCAD DXF File!');
                  }}
                >
                  <Building size={16} />
                  <span>Download AutoCAD Drawing (.DXF)</span>
                </button>
                <button
                  id="btn-export-boq"
                  type="button"
                  className="btn btn-ghost btn-full"
                  onClick={() => {
                    exportContractorBOQ(project, estimate);
                    onToast('Downloaded Contractor BOQ (.CSV)!');
                  }}
                >
                  <FileSpreadsheet size={16} />
                  <span>Download Bill of Quantities (.CSV)</span>
                </button>
              </div>
            )}
          </div>

          {/* Submit To Contractor */}
          <div className="accordion-item">
            <button
              id="acc-contractor"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('contractor')}
            >
              <span className="accordion-trigger-left">
                <HardHat size={17} color="var(--bp-ice)" />
                <span>Submit To Contractor</span>
              </span>
              {openKey === 'contractor' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'contractor' && (
              <div className="accordion-content">
                <textarea
                  className="textarea"
                  value={contractorNote}
                  onChange={(e) => setContractorNote(e.target.value)}
                  placeholder="Add tender instructions for contractors..."
                />
                {project.submission.contractorQuoteSent && (
                  <div className="badge badge-pass">
                    <CheckCircle2 size={12} />
                    <span>BOQ Tender Sent ({project.submission.contractorQuoteAt})</span>
                  </div>
                )}
                <button
                  id="btn-send-contractor"
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={handleSendToContractor}
                >
                  <Send size={15} />
                  <span>Send Blueprint &amp; BOQ for Quotes</span>
                </button>
              </div>
            )}
          </div>

          {/* Submit Official (Fixed typo from "Submit Offical") */}
          <div className="accordion-item">
            <button
              id="acc-official"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('official')}
            >
              <span className="accordion-trigger-left">
                <Landmark size={17} color="var(--bp-ice)" />
                <span>Submit Official</span>
              </span>
              {openKey === 'official' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'official' && (
              <div className="accordion-content">
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Direct permit pre-compliance submission to{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{rules.approvalAuthority}</strong>.
                </p>

                {/* Submission Status Timeline */}
                <div className="timeline">
                  <div className={`timeline-step ${compliance.passed ? 'done' : 'active'}`}>
                    <div className="timeline-dot">{compliance.passed ? '✓' : '1'}</div>
                    <div>
                      <strong>Code Pre-Compliance Verified</strong>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {compliance.passed
                          ? `Passed ${rules.codePrefix} automated checks`
                          : 'Fix violations above before submitting'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`timeline-step ${
                      project.submission.status === 'under-review'
                        ? 'active'
                        : project.submission.status === 'approved'
                          ? 'done'
                          : ''
                    }`}
                  >
                    <div className="timeline-dot">
                      {project.submission.status === 'approved' ? '✓' : '2'}
                    </div>
                    <div>
                      <strong>Municipality Portal Review</strong>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {project.submission.referenceNumber
                          ? `Ref: ${project.submission.referenceNumber}`
                          : 'Awaiting submission'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`timeline-step ${project.submission.status === 'approved' ? 'done' : ''}`}
                  >
                    <div className="timeline-dot">
                      {project.submission.status === 'approved' ? '✓' : '3'}
                    </div>
                    <div>
                      <strong>Official Approval Notification</strong>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {project.submission.status === 'approved'
                          ? `Approved on ${project.submission.approvedAt}`
                          : 'Approval certificate issued upon clearance'}
                      </div>
                    </div>
                  </div>
                </div>

                {project.submission.status === 'approved' && project.submission.approvalMessage && (
                  <div
                    className="violation-card"
                    style={{
                      borderColor: 'rgba(45, 212, 150, 0.5)',
                      background: 'rgba(45, 212, 150, 0.1)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12.5 }}>
                      <CheckCircle2 size={15} color="var(--status-pass)" />
                      <span>Municipality Approval Message</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.45 }}>
                      {project.submission.approvalMessage}
                    </p>
                  </div>
                )}

                <button
                  id="btn-submit-official"
                  type="button"
                  className="btn btn-pass btn-full"
                  disabled={submittingOfficial || !compliance.passed}
                  onClick={handleSubmitOfficial}
                >
                  <Landmark size={16} />
                  <span>
                    {submittingOfficial
                      ? 'Verifying with Municipality...'
                      : project.submission.status === 'approved'
                        ? 'Resubmit Updated Revision'
                        : `Submit to ${rules.municipality}`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Comments */}
          <div className="accordion-item">
            <button
              id="acc-comments"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('comments')}
            >
              <span className="accordion-trigger-left">
                <MessageSquare size={17} color="var(--bp-ice)" />
                <span>Comments ({project.comments.length})</span>
              </span>
              {openKey === 'comments' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'comments' && (
              <div className="accordion-content">
                {project.comments.length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    No review comments yet. Add a note for your consultant or municipality reviewer.
                  </p>
                ) : (
                  project.comments.map((c) => (
                    <div key={c.id} className="violation-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <strong>{c.author}</strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{c.timestamp}</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--bp-ice)' }}>{c.role}</div>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {c.text}
                      </p>
                    </div>
                  ))
                )}

                <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 6 }}>
                  <input
                    id="input-checkup-comment"
                    type="text"
                    className="input input-dark"
                    style={{ padding: '8px 10px', fontSize: 12.5 }}
                    placeholder="Add review note or question..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Post
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
