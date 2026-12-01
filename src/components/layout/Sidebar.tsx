import {
  FilePenLine,
  GraduationCap,
  Users,
  Archive,
  Settings2,
  Sprout,
  LogOut,
} from 'lucide-react';
import type { AppView } from '../../types';
import { useAuth } from '../../context/AuthContext';

const NAV: Array<{ id: AppView; label: string; icon: typeof FilePenLine }> = [
  { id: 'draft', label: 'Draft Summary', icon: FilePenLine },
  { id: 'classes', label: 'Class Master', icon: GraduationCap },
  { id: 'students', label: 'Student Roster', icon: Users },
  { id: 'history', label: 'History Archive', icon: Archive },
  { id: 'config', label: 'Message Config', icon: Settings2 },
];

export function Sidebar({
  view,
  onNavigate,
}: {
  view: AppView;
  onNavigate: (v: AppView) => void;
}) {
  const { user, isDemo, signOut } = useAuth();

  return (
    <aside className="flex h-full w-[260px] shrink-0 flex-col border-r border-ink-200/80 bg-white/80 backdrop-blur">
      <div className="border-b border-ink-100 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sprout-600 text-white shadow-sm shadow-sprout-700/20">
            <Sprout size={20} />
          </div>
          <div>
            <div className="font-display text-lg font-semibold leading-tight text-ink-900">
              SproutNote
            </div>
            <div className="text-xs text-ink-400">Weekly parent updates</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-sprout-50 text-sprout-800 shadow-sm ring-1 ring-sprout-200'
                  : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'
              }`}
            >
              <Icon size={18} className={active ? 'text-sprout-600' : 'text-ink-400'} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-ink-100 p-4">
        <div className="mb-3 truncate text-xs text-ink-500">
          {user?.displayName || user?.email || (isDemo ? 'Local demo teacher' : 'Signed out')}
          {isDemo ? (
            <span className="ml-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
              Demo
            </span>
          ) : null}
        </div>
        <button type="button" className="btn-secondary w-full" onClick={() => void signOut()}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
