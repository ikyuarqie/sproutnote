import type { AppView } from '../../types';

const TITLES: Record<AppView, { crumb: string; subtitle: string }> = {
  draft: {
    crumb: 'Draft Summary',
    subtitle: 'Turn classroom notes into a polished parent message',
  },
  classes: {
    crumb: 'Class Master',
    subtitle: 'Manage classrooms and age groups',
  },
  students: {
    crumb: 'Student Roster',
    subtitle: 'Your children, parents, and class assignments',
  },
  history: {
    crumb: 'History Archive',
    subtitle: 'Browse, revise, and re-copy past weekly summaries',
  },
  config: {
    crumb: 'Message Config',
    subtitle: 'Templates, tone defaults, and Gemini preferences',
  },
};

export function TopBar({ view }: { view: AppView }) {
  const meta = TITLES[view];
  return (
    <header className="border-b border-ink-200/70 bg-white/70 px-6 py-4 backdrop-blur">
      <div className="text-xs font-medium uppercase tracking-wide text-ink-400">
        Workspace / {meta.crumb}
      </div>
      <h1 className="mt-0.5 font-display text-2xl font-semibold text-ink-900">{meta.crumb}</h1>
      <p className="mt-0.5 text-sm text-ink-500">{meta.subtitle}</p>
    </header>
  );
}
