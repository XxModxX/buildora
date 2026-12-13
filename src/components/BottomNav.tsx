import { Home, Plus, User } from 'lucide-react';
import type { AppScreen } from '../types/blueprint';

interface BottomNavProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
}

export function BottomNav({ activeScreen, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        id="nav-home"
        type="button"
        className={`nav-item ${activeScreen === 'home' ? 'active' : ''}`}
        onClick={() => onNavigate('home')}
      >
        <Home size={19} strokeWidth={2.2} />
        <span>Home</span>
      </button>

      <button
        id="nav-add-project"
        type="button"
        className={`nav-item ${activeScreen === 'add-project' ? 'active' : ''}`}
        onClick={() => onNavigate('add-project')}
      >
        <Plus size={20} strokeWidth={2.4} />
        <span>New Plan</span>
      </button>

      <button
        id="nav-profile"
        type="button"
        className={`nav-item ${activeScreen === 'profile' ? 'active' : ''}`}
        onClick={() => onNavigate('profile')}
      >
        <User size={19} strokeWidth={2.2} />
        <span>Profile</span>
      </button>
    </nav>
  );
}
