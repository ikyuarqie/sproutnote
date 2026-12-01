import { useEffect, useMemo, useState } from 'react';
import { ClipboardCopy, Save, Search, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useData } from '../context/DataContext';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';
import { buildFullMessage, copyText } from '../lib/templates';
import type { SummaryRecord } from '../types';

interface HistoryArchiveProps {
  initialStudentId?: string;
}

export function HistoryArchive({ initialStudentId }: HistoryArchiveProps) {
  const { students, classes, summaries, editSummary, removeSummary, config } =
    useData();
  const { toast } = useToast();

  const [studentFilter, setStudentFilter] = useState(initialStudentId || 'all');
  const [classFilter, setClassFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<SummaryRecord | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialStudentId) setStudentFilter(initialStudentId);
  }, [initialStudentId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summaries.filter((s) => {
      if (studentFilter !== 'all' && s.studentId !== studentFilter) return false;
      if (classFilter !== 'all' && s.classNameSnapshot !== classFilter) return false;
      if (!q) return true;
      return (
        s.studentNameSnapshot.toLowerCase().includes(q) ||
        s.classNameSnapshot.toLowerCase().includes(q) ||
        s.weekLabel.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.bodyText.toLowerCase().includes(q)
      );
    });
  }, [summaries, studentFilter, classFilter, query]);

  useEffect(() => {
    if (!filtered.length) {
      setSelectedId('');
      setDraft(null);
      return;
    }
    const stillThere = filtered.some((s) => s.id === selectedId);
    const nextId = stillThere ? selectedId : filtered[0].id;
    setSelectedId(nextId);
    const found = filtered.find((s) => s.id === nextId) || null;
    setDraft(found ? { ...found } : null);
  }, [filtered, selectedId]);

  const classOptions = useMemo(() => {
    const names = [
      ...classes.map((c) => c.className),
      ...summaries.map((s) => s.classNameSnapshot),
    ];
    return Array.from(new Set(names)).sort();
  }, [classes, summaries]);

  const onSelect = (id: string) => {
    setSelectedId(id);
    const found = summaries.find((s) => s.id === id);
    setDraft(found ? { ...found } : null);
  };

  const onCopy = async (text: string, label: string) => {
    const ok = await copyText(text);
    toast(ok ? `${label} copied` : 'Copy failed', ok ? 'success' : 'error');
  };

  const onSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const fullMessage = buildFullMessage({
        subject: draft.subject,
        header: draft.headerText,
        body: draft.bodyText,
        footer: draft.footerText,
        includeSubject: true,
      });
      await editSummary(draft.id, {
        subject: draft.subject,
        headerText: draft.headerText,
        bodyText: draft.bodyText,
        footerText: draft.footerText,
        fullMessage,
        observations: draft.observations,
        weekLabel: draft.weekLabel,
        highlights: draft.highlights,
      });
      toast('Revision saved');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!draft) return;
    if (!window.confirm(`Delete summary for ${draft.studentNameSnapshot} (${draft.weekLabel})?`)) {
      return;
    }
    try {
      await removeSummary(draft.id);
      toast('Summary deleted');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const fullPreview = draft
    ? buildFullMessage({
        subject: draft.subject,
        header: draft.headerText,
        body: draft.bodyText,
        footer: draft.footerText,
        includeSubject: config.includeSubjectInCopy,
      })
    : '';

  return (
    <div className="space-y-5">
      <div className="grid gap-3 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            className="field pl-9"
            placeholder="Search summaries…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="field"
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
        >
          <option value="all">All students</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.studentName}
            </option>
          ))}
        </select>
        <select
          className="field"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
        >
          <option value="all">All classes</option>
          {classOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No summaries yet"
          description="Generate and save weekly drafts from Draft Summary. They’ll appear here for re-copy and revision."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="card max-h-[70vh] overflow-y-auto p-2">
            {filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(s.id)}
                className={`mb-1 w-full rounded-xl px-3 py-3 text-left transition ${
                  selectedId === s.id
                    ? 'bg-sprout-50 ring-1 ring-sprout-200'
                    : 'hover:bg-ink-50'
                }`}
              >
                <div className="font-medium text-ink-900">{s.studentNameSnapshot}</div>
                <div className="text-xs text-ink-500">
                  {s.classNameSnapshot} · {s.weekLabel}
                </div>
                <div className="mt-1 text-[11px] text-ink-400">
                  {format(s.createdAt, 'MMM d, yyyy')}
                </div>
              </button>
            ))}
          </div>

          {draft ? (
            <div className="card space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink-900">
                    {draft.studentNameSnapshot}
                  </h2>
                  <p className="text-sm text-ink-500">
                    {draft.classNameSnapshot} · Parent: {draft.parentNameSnapshot}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void onCopy(fullPreview, 'Full draft')}
                  >
                    <ClipboardCopy size={16} />
                    Copy full
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void onCopy(draft.subject, 'Subject')}
                  >
                    Copy subject
                  </button>
                  <button type="button" className="btn-danger" onClick={() => void onDelete()}>
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Week label</label>
                  <input
                    className="field"
                    value={draft.weekLabel}
                    onChange={(e) =>
                      setDraft((d) => (d ? { ...d, weekLabel: e.target.value } : d))
                    }
                  />
                </div>
                <div>
                  <label className="label">Subject</label>
                  <input
                    className="field"
                    value={draft.subject}
                    onChange={(e) =>
                      setDraft((d) => (d ? { ...d, subject: e.target.value } : d))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="label">Header</label>
                <textarea
                  className="field min-h-16"
                  value={draft.headerText}
                  onChange={(e) =>
                    setDraft((d) => (d ? { ...d, headerText: e.target.value } : d))
                  }
                />
              </div>
              <div>
                <label className="label">Body</label>
                <textarea
                  className="field min-h-48"
                  value={draft.bodyText}
                  onChange={(e) =>
                    setDraft((d) => (d ? { ...d, bodyText: e.target.value } : d))
                  }
                />
              </div>
              <div>
                <label className="label">Footer</label>
                <textarea
                  className="field min-h-20"
                  value={draft.footerText}
                  onChange={(e) =>
                    setDraft((d) => (d ? { ...d, footerText: e.target.value } : d))
                  }
                />
              </div>
              <div>
                <label className="label">Raw teacher notes</label>
                <textarea
                  className="field min-h-28"
                  value={draft.observations}
                  onChange={(e) =>
                    setDraft((d) => (d ? { ...d, observations: e.target.value } : d))
                  }
                />
              </div>

              <button
                type="button"
                className="btn-primary"
                disabled={saving}
                onClick={() => void onSave()}
              >
                <Save size={16} />
                {saving ? 'Saving…' : 'Save revisions'}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
