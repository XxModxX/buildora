import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  CheckCircle2,
  FolderOpen,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { BlueprintThumbnail } from '../components/BlueprintThumbnail';
import { getRegionRuleSet } from '../data/regions';
import { evaluateCompliance } from '../engine/complianceEngine';
import type { BlueprintProject, UserProfile } from '../types/blueprint';
import { formatArea } from '../utils/units';

interface HomeScreenProps {
  user: UserProfile;
  projects: BlueprintProject[];
  onOpenProject: (projectId: string) => void;
  onCreateNew: () => void;
  onToggleSave: (projectId: string) => void;
}

type LibraryFilter = 'all' | 'saved' | 'collections';

export function HomeScreen({
  user,
  projects,
  onOpenProject,
  onCreateNew,
  onToggleSave,
}: HomeScreenProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [activeCollection, setActiveCollection] = useState<string>('All');
  const [showNotifs, setShowNotifs] = useState(false);

  const enrichedProjects = useMemo(
    () =>
      projects.map((p) => ({
        project: p,
        compliance: evaluateCompliance(p),
        region: getRegionRuleSet(p.regionId),
      })),
    [projects]
  );

  const collections = useMemo(() => {
    const set = new Set<string>(['All']);
    projects.forEach((p) => set.add(p.collection));
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    return enrichedProjects.filter(({ project, region }) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        project.name.toLowerCase().includes(q) ||
        project.projectType.toLowerCase().includes(q) ||
        region.country.toLowerCase().includes(q) ||
        region.municipality.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filter === 'saved') return project.saved;
      if (filter === 'collections' && activeCollection !== 'All') {
        return project.collection === activeCollection;
      }
      return true;
    });
  }, [enrichedProjects, search, filter, activeCollection]);

  const notifications = useMemo(() => {
    const items: { id: string; title: string; body: string; status: 'pass' | 'warn'; projectId: string }[] = [];
    enrichedProjects.forEach(({ project, compliance }) => {
      if (project.submission.status === 'approved') {
        items.push({
          id: `n-app-${project.id}`,
          title: `Municipality Approved — ${project.name}`,
          body: project.submission.approvalMessage ?? 'Blueprint permit approved.',
          status: 'pass',
          projectId: project.id,
        });
      } else if (!compliance.passed) {
        items.push({
          id: `n-vio-${project.id}`,
          title: `${compliance.violations.length} Code Alert(s) — ${project.name}`,
          body: 'Tap to inspect violations and run one-click AI Auto-Fix.',
          status: 'warn',
          projectId: project.id,
        });
      }
    });
    return items;
  }, [enrichedProjects]);

  const defaultRegion = getRegionRuleSet(user.defaultRegionId);

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-left">
          <button
            id="btn-notifications"
            type="button"
            className="icon-btn"
            aria-label="Notifications"
            onClick={() => setShowNotifs(true)}
          >
            <Bell size={18} />
            {notifications.length > 0 && <span className="notif-dot" />}
          </button>
        </div>

        <h1 className="top-bar-title" style={{ fontFamily: 'var(--font-brand)', letterSpacing: '0.14em' }}>
          BLUEPRINT
        </h1>

        <div className="top-bar-right">
          <span className="badge badge-info">{defaultRegion.country}</span>
        </div>
      </header>

      <main className="screen-body">
        {/* Search */}
        <div className="search-box">
          <Search size={16} />
          <input
            id="home-search"
            type="search"
            className="input"
            placeholder="Search blueprints, villas, shops, codes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Library Section */}
        <section style={{ marginBottom: 18 }}>
          <div className="section-header">
            <h2 className="section-title">Library</h2>
            <span className="section-subtitle">
              {projects.filter((p) => p.saved).length} saved
            </span>
          </div>

          <div className="pill-row" style={{ marginBottom: 10 }}>
            <button
              id="filter-all"
              type="button"
              className={`pill-tab ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All items
            </button>
            <button
              id="filter-saved"
              type="button"
              className={`pill-tab ${filter === 'saved' ? 'active' : ''}`}
              onClick={() => setFilter('saved')}
            >
              Saved
            </button>
            <button
              id="filter-collections"
              type="button"
              className={`pill-tab ${filter === 'collections' ? 'active' : ''}`}
              onClick={() => setFilter('collections')}
            >
              Collections
            </button>
          </div>

          {filter === 'collections' && (
            <div className="pill-row" style={{ marginBottom: 10 }}>
              {collections.map((col) => (
                <button
                  key={col}
                  type="button"
                  className={`badge ${activeCollection === col ? 'badge-pass' : 'badge-info'}`}
                  style={{ cursor: 'pointer', padding: '5px 10px' }}
                  onClick={() => setActiveCollection(col)}
                >
                  <FolderOpen size={11} />
                  <span>{col}</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Status Banner */}
          <div
            className="surface-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '11px 13px',
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                Active Standard: {defaultRegion.codeName}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                Setbacks {defaultRegion.setbacks.frontM}m front · {defaultRegion.setbacks.sideM}m side · Max{' '}
                {Math.round(defaultRegion.maxBuiltUpRatioResidential * 100)}% coverage
              </div>
            </div>
            <CheckCircle2 size={20} color="var(--status-pass)" style={{ flexShrink: 0 }} />
          </div>
        </section>

        {/* Projects Grid */}
        <section style={{ marginBottom: 18 }}>
          <div className="section-header">
            <h2 className="section-title">Projects</h2>
            <span className="section-subtitle">{filtered.length} blueprint(s)</span>
          </div>

          {filtered.length === 0 ? (
            <div
              className="surface-card"
              style={{ textAlign: 'center', padding: '26px 16px' }}
            >
              <p style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>
                {filter === 'saved' ? 'Your saved library is empty' : 'No matching blueprints'}
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {filter === 'saved'
                  ? 'Bookmark projects to keep them handy here.'
                  : 'Try another search term or generate a new AI blueprint.'}
              </p>
            </div>
          ) : (
            <div className="projects-grid">
              {filtered.map(({ project, compliance, region }) => (
                <div key={project.id} className="project-card">
                  <div
                    className="project-thumb-wrap"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onOpenProject(project.id)}
                  >
                    <BlueprintThumbnail rooms={project.rooms} plot={project.plot} />
                    <button
                      type="button"
                      className={`project-bookmark-btn ${project.saved ? 'saved' : ''}`}
                      aria-label={project.saved ? 'Remove from saved' : 'Save to library'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(project.id);
                      }}
                    >
                      <Bookmark size={13} fill={project.saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="project-card-body"
                    style={{ textAlign: 'left' }}
                    onClick={() => onOpenProject(project.id)}
                  >
                    <span className="project-card-title">{project.name}</span>
                    <div className="project-card-meta">
                      <span>{region.country}</span>
                      <span className="mono">{formatArea(compliance.builtUpAreaSqm, user.unit)}</span>
                    </div>
                    <div style={{ marginTop: 3 }}>
                      {project.submission.status === 'approved' ? (
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(18, 140, 96, 0.14)',
                            color: '#0c6b49',
                            fontSize: 10.5,
                          }}
                        >
                          <CheckCircle2 size={11} /> Approved
                        </span>
                      ) : compliance.passed ? (
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(18, 140, 96, 0.12)',
                            color: '#0c6b49',
                            fontSize: 10.5,
                          }}
                        >
                          <CheckCircle2 size={11} /> {compliance.score}% Compliant
                        </span>
                      ) : (
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(220, 68, 68, 0.14)',
                            color: '#b42323',
                            fontSize: 10.5,
                          }}
                        >
                          <AlertTriangle size={11} /> {compliance.violations.length} Alert(s)
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Primary CTA matching Figma */}
        <button
          id="btn-home-generate-ai"
          type="button"
          className="btn btn-primary btn-full"
          style={{ padding: '13px 18px' }}
          onClick={onCreateNew}
        >
          <Sparkles size={17} />
          <span>Generate AI Blueprint</span>
        </button>
      </main>

      {/* Notification Modal */}
      {showNotifs && (
        <div className="modal-backdrop" onClick={() => setShowNotifs(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="top-bar">
              <span className="top-bar-title">Municipality &amp; Code Notifications</span>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close notifications"
                onClick={() => setShowNotifs(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', padding: 18 }}>
                  All caught up! No pending notifications.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`violation-card ${n.status === 'warn' ? 'warning' : ''}`}
                    style={{ textAlign: 'left' }}
                    onClick={() => {
                      setShowNotifs(false);
                      onOpenProject(n.projectId);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13 }}>
                      {n.status === 'pass' ? (
                        <CheckCircle2 size={15} color="var(--status-pass)" />
                      ) : (
                        <AlertTriangle size={15} color="var(--status-warn)" />
                      )}
                      <span>{n.title}</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {n.body}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
