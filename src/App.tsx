import { useEffect, useState } from 'react';
import { CheckCircle2, Compass, Maximize2, Smartphone } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { DEFAULT_USER_PROFILE, SEED_PROJECTS } from './data/seedProjects';
import { AddProjectScreen } from './screens/AddProjectScreen';
import { CheckupScreen } from './screens/CheckupScreen';
import { EditingStudioScreen } from './screens/EditingStudioScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SignInScreen } from './screens/SignInScreen';
import type {
  AppScreen,
  BlueprintProject,
  RegionCodeId,
  UserProfile,
  UserRole,
} from './types/blueprint';

const STORAGE_PROJECTS_KEY = 'blueprint_app_projects_v1';
const STORAGE_USER_KEY = 'blueprint_app_user_v1';
const STORAGE_AUTH_KEY = 'blueprint_app_authed_v1';

function loadInitialProjects(): BlueprintProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BlueprintProject[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to seed data
  }
  return SEED_PROJECTS;
}

function loadInitialUser(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    if (raw) return { ...DEFAULT_USER_PROFILE, ...(JSON.parse(raw) as Partial<UserProfile>) };
  } catch {
    // Fallback to default
  }
  return DEFAULT_USER_PROFILE;
}

export function App() {
  const [isAuthed, setIsAuthed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [screen, setScreen] = useState<AppScreen>(() => (isAuthed ? 'home' : 'signin'));
  const [user, setUser] = useState<UserProfile>(loadInitialUser);
  const [projects, setProjects] = useState<BlueprintProject[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0]?.id ?? '');
  const [expandedMode, setExpandedMode] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
    } catch {
      // ignore quota errors
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AUTH_KEY, isAuthed ? 'true' : 'false');
    } catch {
      // ignore
    }
  }, [isAuthed]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3000);
  };

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? SEED_PROJECTS[0];

  const handleCompleteAuth = (payload: {
    name: string;
    email: string;
    role: UserRole;
    defaultRegionId: RegionCodeId;
  }) => {
    setUser((prev) => ({
      ...prev,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      defaultRegionId: payload.defaultRegionId,
    }));
    setIsAuthed(true);
    setScreen('home');
    showToast(`Welcome, ${payload.name}!`);
  };

  const handleSignOut = () => {
    setIsAuthed(false);
    setScreen('signin');
    showToast('Signed out');
  };

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setScreen('studio');
  };

  const handleProjectCreated = (newProject: BlueprintProject) => {
    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectId(newProject.id);
    setUser((prev) => ({
      ...prev,
      aiCreditsRemaining: Math.max(0, prev.aiCreditsRemaining - 1),
    }));
    setScreen('studio');
    showToast(`AI Blueprint "${newProject.name}" generated!`);
  };

  const handleUpdateProject = (updated: BlueprintProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleToggleSave = (projectId: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, saved: !p.saved } : p))
    );
  };

  const showBottomNav =
    isAuthed && (screen === 'home' || screen === 'add-project' || screen === 'profile');

  return (
    <div className={`app-stage ${expandedMode ? 'expanded-mode' : ''}`}>
      {/* Desktop Presentation Toolbar (Hidden automatically on real mobile viewports) */}
      <div className="desktop-toolbar">
        <div className="desktop-brand-mini">
          <Compass size={15} />
          <span className="wordmark">BLUEPRINT</span>
          <span style={{ opacity: 0.6 }}>· Oman &amp; Global Code AI</span>
        </div>
        <button
          id="btn-toggle-viewport"
          type="button"
          className="view-mode-btn"
          onClick={() => setExpandedMode((v) => !v)}
        >
          {expandedMode ? <Smartphone size={13} /> : <Maximize2 size={13} />}
          <span>{expandedMode ? 'Mobile Frame' : 'Studio Wide'}</span>
        </button>
      </div>

      {/* App Shell */}
      <div className="app-shell">
        {toast && (
          <div className="toast-banner" role="status">
            <CheckCircle2 size={15} color="var(--status-pass)" />
            <span>{toast}</span>
          </div>
        )}

        {screen === 'signin' && <SignInScreen onCompleteAuth={handleCompleteAuth} />}

        {screen === 'home' && (
          <HomeScreen
            user={user}
            projects={projects}
            onOpenProject={handleOpenProject}
            onCreateNew={() => setScreen('add-project')}
            onToggleSave={handleToggleSave}
          />
        )}

        {screen === 'add-project' && (
          <AddProjectScreen
            defaultRegionId={user.defaultRegionId}
            unit={user.unit}
            onBack={() => setScreen('home')}
            onProjectCreated={handleProjectCreated}
          />
        )}

        {screen === 'studio' && activeProject && (
          <EditingStudioScreen
            project={activeProject}
            unit={user.unit}
            onBack={() => setScreen('home')}
            onUpdateProject={handleUpdateProject}
            onOpenCheckup={() => setScreen('checkup')}
            onToast={showToast}
          />
        )}

        {screen === 'checkup' && activeProject && (
          <CheckupScreen
            project={activeProject}
            user={user}
            onBackToStudio={() => setScreen('studio')}
            onOpenProfile={() => setScreen('profile')}
            onUpdateProject={handleUpdateProject}
            onToast={showToast}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            user={user}
            projects={projects}
            onUpdateUser={(patch) => setUser((prev) => ({ ...prev, ...patch }))}
            onOpenProject={handleOpenProject}
            onSignOut={handleSignOut}
          />
        )}

        {showBottomNav && <BottomNav activeScreen={screen} onNavigate={setScreen} />}
      </div>
    </div>
  );
}

export default App;
