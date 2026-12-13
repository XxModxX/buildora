import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Globe,
  History,
  LogOut,
  MessageSquare,
  Ruler,
  Shield,
  User,
} from 'lucide-react';
import { getRegionRuleSet, REGION_LIST } from '../data/regions';
import type {
  BlueprintProject,
  MeasurementUnit,
  RegionCodeId,
  UserProfile,
  UserRole,
} from '../types/blueprint';

interface ProfileScreenProps {
  user: UserProfile;
  projects: BlueprintProject[];
  onUpdateUser: (patch: Partial<UserProfile>) => void;
  onOpenProject: (projectId: string) => void;
  onSignOut: () => void;
}

type SectionKey =
  | 'region'
  | 'history'
  | 'messages'
  | 'measurements'
  | 'subscriptions'
  | 'credits';

const USER_ROLES: UserRole[] = [
  'Homeowner',
  'Architect / Consultant',
  'Contractor',
  'Real Estate Developer',
];

export function ProfileScreen({
  user,
  projects,
  onUpdateUser,
  onOpenProject,
  onSignOut,
}: ProfileScreenProps) {
  const [openKey, setOpenKey] = useState<SectionKey | null>('region');
  const activeRegion = getRegionRuleSet(user.defaultRegionId);

  const toggle = (key: SectionKey) => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const submittedProjects = projects.filter((p) => p.submission.status !== 'draft');

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-left" />
        <h1 className="top-bar-title">Profile</h1>
        <div className="top-bar-right">
          <button
            id="btn-signout"
            type="button"
            className="icon-btn"
            aria-label="Sign out"
            title="Sign out"
            onClick={onSignOut}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="screen-body">
        {/* User Identity Header */}
        <div
          className="surface-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--bp-ice)',
              color: 'var(--text-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <User size={28} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              {user.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {user.email}
            </div>
            <div className="pill-row" style={{ marginTop: 7 }}>
              <span className="badge badge-info">{user.role}</span>
              <span className="badge badge-pass">{activeRegion.country}</span>
            </div>
          </div>
        </div>

        {/* Role Quick Switcher */}
        <div className="field-group" style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor="profile-role">
            Account Persona
          </label>
          <select
            id="profile-role"
            className="select"
            value={user.role}
            onChange={(e) => onUpdateUser({ role: e.target.value as UserRole })}
          >
            {USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Corrected & Enhanced Profile Accordions matching Figma */}
        <div className="accordion-list">
          {/* 1. Region (Fixed typo from "Gegion") */}
          <div className="accordion-item">
            <button
              id="acc-region"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('region')}
            >
              <span className="accordion-trigger-left">
                <Globe size={17} color="var(--bp-ice)" />
                <span>Region &amp; Building Code</span>
              </span>
              {openKey === 'region' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'region' && (
              <div className="accordion-content">
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Choose the default country and municipal building code applied to newly generated blueprints.
                </p>
                <select
                  id="profile-region-select"
                  className="select"
                  value={user.defaultRegionId}
                  onChange={(e) => {
                    const nextId = e.target.value as RegionCodeId;
                    const nextRegion = getRegionRuleSet(nextId);
                    onUpdateUser({
                      defaultRegionId: nextId,
                      unit: nextRegion.defaultUnit,
                    });
                  }}
                >
                  {REGION_LIST.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.country} — {r.codeName}
                    </option>
                  ))}
                </select>
                <div className="stat-grid">
                  <div className="stat-tile">
                    <span className="stat-tile-label">Front / Side Setback</span>
                    <span className="stat-tile-value">
                      {activeRegion.setbacks.frontM}m / {activeRegion.setbacks.sideM}m
                    </span>
                  </div>
                  <div className="stat-tile">
                    <span className="stat-tile-label">Local Currency</span>
                    <span className="stat-tile-value">{activeRegion.currency}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. History (Fixed capitalization) */}
          <div className="accordion-item">
            <button
              id="acc-history"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('history')}
            >
              <span className="accordion-trigger-left">
                <History size={17} color="var(--bp-ice)" />
                <span>History</span>
              </span>
              {openKey === 'history' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'history' && (
              <div className="accordion-content">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="violation-card"
                    style={{ textAlign: 'left' }}
                    onClick={() => onOpenProject(p.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{p.name}</span>
                      <span className={`badge ${p.submission.status === 'approved' ? 'badge-pass' : 'badge-info'}`}>
                        {p.submission.status.toUpperCase()}
                      </span>
                    </div>
                    <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      Updated {p.updatedAt} · {p.submission.referenceNumber ?? 'Local Draft'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3. Direct Messages (Fixed capitalization) */}
          <div className="accordion-item">
            <button
              id="acc-messages"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('messages')}
            >
              <span className="accordion-trigger-left">
                <MessageSquare size={17} color="var(--bp-ice)" />
                <span>Direct Messages</span>
              </span>
              {openKey === 'messages' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'messages' && (
              <div className="accordion-content">
                <div className="violation-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700 }}>
                    <span>Muscat Municipality Permits</span>
                    <span style={{ color: 'var(--status-pass)', fontSize: 11 }}>Approved</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {submittedProjects.length > 0
                      ? `Latest Ref ${submittedProjects[0].submission.referenceNumber ?? 'PENDING'}: Pre-compliance drawing verified under Oman Building Code.`
                      : 'Submit a compliant blueprint from Checkup Screen to receive official approval messages here.'}
                  </p>
                </div>
                <div className="violation-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700 }}>
                    <span>Al-Maha Engineering Consultancy</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Partner</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    Available for 24-hour digital structural stamp review on BLUEPRINT verified submissions.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 4. Measurements */}
          <div className="accordion-item">
            <button
              id="acc-measurements"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('measurements')}
            >
              <span className="accordion-trigger-left">
                <Ruler size={17} color="var(--bp-ice)" />
                <span>Measurements</span>
              </span>
              {openKey === 'measurements' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'measurements' && (
              <div className="accordion-content">
                <div className="pill-row">
                  {(['metric', 'imperial'] as MeasurementUnit[]).map((u) => (
                    <button
                      key={u}
                      id={`unit-${u}`}
                      type="button"
                      className={`pill-tab ${user.unit === u ? 'active' : ''}`}
                      onClick={() => onUpdateUser({ unit: u })}
                    >
                      {u === 'metric' ? 'Metric (m, m²)' : 'Imperial (ft, ft²)'}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Metric is standard across Oman, GCC, and Europe; Imperial is used in the United States.
                </p>
              </div>
            )}
          </div>

          {/* 5. Subscriptions */}
          <div className="accordion-item">
            <button
              id="acc-subscriptions"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('subscriptions')}
            >
              <span className="accordion-trigger-left">
                <CreditCard size={17} color="var(--bp-ice)" />
                <span>Subscriptions</span>
              </span>
              {openKey === 'subscriptions' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'subscriptions' && (
              <div className="accordion-content">
                {(['Free Starter', 'Pro Architect', 'Enterprise Office'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className="violation-card"
                    style={{
                      textAlign: 'left',
                      borderColor: user.planTier === tier ? 'var(--status-pass)' : undefined,
                    }}
                    onClick={() => onUpdateUser({ planTier: tier })}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{tier}</span>
                      {user.planTier === tier && <CheckCircle2 size={15} color="var(--status-pass)" />}
                    </div>
                    <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {tier === 'Free Starter' && '0 OMR/mo · 5 AI plans, Oman compliance check'}
                      {tier === 'Pro Architect' && '12 OMR/mo · Unlimited AI plans, DXF/PDF export & 3D AR'}
                      {tier === 'Enterprise Office' && '45 OMR/mo · Multi-country codes, team seats & API'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 6. Credits & Rights */}
          <div className="accordion-item">
            <button
              id="acc-credits"
              type="button"
              className="accordion-trigger"
              onClick={() => toggle('credits')}
            >
              <span className="accordion-trigger-left">
                <Shield size={17} color="var(--bp-ice)" />
                <span>Credits &amp; Rights</span>
              </span>
              {openKey === 'credits' ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
            {openKey === 'credits' && (
              <div className="accordion-content">
                <div className="stat-grid">
                  <div className="stat-tile">
                    <span className="stat-tile-label">AI Blueprint Credits</span>
                    <span className="stat-tile-value">{user.aiCreditsRemaining}</span>
                  </div>
                  <div className="stat-tile">
                    <span className="stat-tile-label">Drawing Ownership</span>
                    <span className="stat-tile-value" style={{ fontSize: 12 }}>
                      100% Client
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45, display: 'flex', gap: 6 }}>
                  <Award size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    You retain full commercial and municipal submission rights for all generated PDF, DXF, and BOQ outputs.
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
