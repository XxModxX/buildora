import { useState } from 'react';
import {
  Building2,
  Compass,
  HardHat,
  Home,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { REGION_LIST } from '../data/regions';
import type { RegionCodeId, UserRole } from '../types/blueprint';

interface SignInScreenProps {
  onCompleteAuth: (payload: {
    name: string;
    email: string;
    role: UserRole;
    defaultRegionId: RegionCodeId;
  }) => void;
}

const ROLES: { value: UserRole; label: string; icon: typeof Home }[] = [
  { value: 'Homeowner', label: 'Homeowner', icon: Home },
  { value: 'Architect / Consultant', label: 'Architect / Office', icon: Compass },
  { value: 'Contractor', label: 'Contractor', icon: HardHat },
  { value: 'Real Estate Developer', label: 'Developer', icon: Building2 },
];

export function SignInScreen({ onCompleteAuth }: SignInScreenProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('Homeowner');
  const [regionId, setRegionId] = useState<RegionCodeId>('oman-muscat');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedEmail = email.trim() || 'wahhaj@blueprint.om';
    const resolvedName =
      name.trim() ||
      resolvedEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    onCompleteAuth({
      name: resolvedName,
      email: resolvedEmail,
      role,
      defaultRegionId: regionId,
    });
  };

  const handleSocialAuth = (provider: 'Google' | 'Apple') => {
    onCompleteAuth({
      name: provider === 'Google' ? 'Wahhaj Al-Harthi' : 'Al-Harthi Studio',
      email: provider === 'Google' ? 'wahhaj@blueprint.om' : 'studio@blueprint.om',
      role,
      defaultRegionId: regionId,
    });
  };

  return (
    <div className="screen-body" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="signin-wrap">
        <div className="brand-hero">
          <div className="brand-mark" aria-hidden="true">
            <Compass size={28} strokeWidth={1.7} />
          </div>
          <h1 className="brand-wordmark">BLUEPRINT</h1>
          <p className="brand-tagline">
            AI architectural floorplans verified against Oman &amp; global building codes.
          </p>
        </div>

        {/* Mode Toggle */}
        <div
          className="pill-row"
          style={{ justifyContent: 'center', marginBottom: 2 }}
          role="tablist"
        >
          <button
            id="tab-signup"
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`pill-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => setMode('signup')}
          >
            Create Account
          </button>
          <button
            id="tab-signin"
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={`pill-tab ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => setMode('signin')}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-name">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className="input"
                placeholder="e.g. Wahhaj Al-Harthi"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="input"
              placeholder="email@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {mode === 'signup' && (
            <>
              <div className="field-group">
                <span className="field-label">Account Role</span>
                <div className="role-grid">
                  {ROLES.map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      className={`role-chip ${role === value ? 'active' : ''}`}
                      onClick={() => setRole(value)}
                    >
                      <Icon size={14} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-region">
                  <span>Primary Building Code Region</span>
                  <Landmark size={13} />
                </label>
                <select
                  id="auth-region"
                  className="select"
                  value={regionId}
                  onChange={(e) => setRegionId(e.target.value as RegionCodeId)}
                >
                  {REGION_LIST.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.country} — {r.municipality}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <button
            id="btn-auth-continue"
            type="submit"
            className="btn btn-primary btn-full"
            style={{ marginTop: 4 }}
          >
            {mode === 'signup' ? 'Continue & Start Designing' : 'Sign In to Workspace'}
          </button>
        </form>

        <div className="divider-or">or</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            id="btn-google-auth"
            type="button"
            className="btn btn-white btn-full"
            onClick={() => handleSocialAuth('Google')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.12A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.12Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.12C6.23 6.88 8.88 4.77 12 4.77Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <button
            id="btn-apple-auth"
            type="button"
            className="btn btn-white btn-full"
            onClick={() => handleSocialAuth('Apple')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M16.36 1.64c0 1.14-.42 2.2-1.15 2.98-.78.84-2.06 1.49-3.16 1.4-.14-1.1.38-2.25 1.12-3.01.79-.82 2.13-1.43 3.19-1.37Zm3.34 15.24c-.53 1.2-.79 1.74-1.48 2.8-.96 1.47-2.32 3.3-4 3.32-1.5.02-1.88-.97-3.91-.96-2.02.01-2.45.98-3.95.96-1.68-.02-2.97-1.67-3.93-3.14C-.27 16.05-.75 11.42 1.2 8.42c1.38-2.12 3.55-3.36 5.61-3.36 2.08 0 3.39 1.13 5.11 1.13 1.67 0 2.69-1.13 5.09-1.13 1.83 0 3.76.99 5.13 2.71-4.51 2.47-3.78 8.9.56 9.11Z" />
            </svg>
            <span>Continue with Apple</span>
          </button>
        </div>

        <p
          style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            textAlign: 'center',
            lineHeight: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
          }}
        >
          <ShieldCheck size={13} style={{ flexShrink: 0 }} />
          <span>By continuing, you agree to BLUEPRINT Terms of Service &amp; Privacy Policy.</span>
        </p>
      </div>
    </div>
  );
}
