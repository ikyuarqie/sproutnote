import type { ReactNode } from 'react';
import type { AppView } from '../../types';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell({
  view,
  onNavigate,
  children,
}: {
  view: AppView;
  onNavigate: (v: AppView) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0">
      <Sidebar view={view} onNavigate={onNavigate} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar view={view} />
        <main className="min-h-0 flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
