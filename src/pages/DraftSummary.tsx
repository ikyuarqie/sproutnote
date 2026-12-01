import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Loader2,
  Save,
  Sparkles,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../components/ui/Toast';
import {
  applyTemplate,
  buildFullMessage,
  buildVars,
  copyText,
} from '../lib/templates';
import {
  currentWeekDefaults,
  formatWeekLabel,
  fromInputDate,
  shiftWeek,
  toInputDate,
} from '../lib/week';
import type { LengthOption, ToneOption } from '../types';

interface DraftSummaryProps {
  initialStudentId?: string;
}

export function DraftSummary({ initialStudentId }: DraftSummaryProps) {
  const { students, summaries, config, addSummary, lastSummaryForStudent } =
    useData();
  const { toast } = useToast();

  const weekDefaults = currentWeekDefaults();
  const [studentId, setStudentId] = useState(initialStudentId || '');
  const [weekStart, setWeekStart] = useState(weekDefaults.start);
  const [weekEnd, setWeekEnd] = useState(weekDefaults.end);
  const [observations, setObservations] = useState('');
  const [tone, setTone] = useState<ToneOption>(config.defaultTone);
  const [length, setLength] = useState<LengthOption>(config.defaultLength);
  const [useContinuity, setUseContinuity] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [subjectMode, setSubjectMode] = useState<'template' | 'ai'>('template');
  const [templateSubject, setTemplateSubject] = useState('');
  const [aiSubject, setAiSubject] = useState('');
  const [headerText, setHeaderText] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [footerText, setFooterText] = useState('');
  const [highlights, setHighlights] = useState<string[]>([]);
  const [showLastNotes, setShowLastNotes] = useState(false);

  useEffect(() => {
    if (initialStudentId) setStudentId(initialStudentId);
  }, [initialStudentId]);

  useEffect(() => {
    setTone(config.defaultTone);
    setLength(config.defaultLength);
  }, [config.defaultTone, config.defaultLength]);

  const student = useMemo(
    () => students.find((s) => s.id === studentId) || null,
    [students, studentId],
  );

  const weekLabel = useMemo(() => {
    const s = fromInputDate(weekStart);
    const e = fromInputDate(weekEnd);
    if (s && e) return formatWeekLabel(s, e);
    return weekDefaults.label;
  }, [weekStart, weekEnd, weekDefaults.label]);

  const lastSummary = studentId
    ? lastSummaryForStudent(studentId)
    : undefined;

  const reportCount = useMemo(
    () => summaries.filter((s) => s.studentId === studentId).length,
    [summaries, studentId],
  );

  // Prefill header/footer/subject from templates when student or week changes
  useEffect(() => {
    const vars = buildVars(student, weekLabel);
    setTemplateSubject(applyTemplate(config.subjectTemplate, vars));
    setHeaderText(applyTemplate(config.headerTemplate, vars));
    setFooterText(applyTemplate(config.footerTemplate, vars));
  }, [student, weekLabel, config.subjectTemplate, config.headerTemplate, config.footerTemplate]);

  const subject =
    subjectMode === 'ai' && aiSubject.trim()
      ? aiSubject
      : templateSubject;

  const preview = buildFullMessage({
    subject,
    header: headerText,
    body: bodyText,
    footer: footerText,
    includeSubject: config.includeSubjectInCopy,
  });

  const previewNoSubject = buildFullMessage({
    subject,
    header: headerText,
    body: bodyText,
    footer: footerText,
    includeSubject: false,
  });

  const stepWeek = (delta: number) => {
    const next = shiftWeek(weekStart, delta);
    setWeekStart(next.start);
    setWeekEnd(next.end);
  };

  const goThisWeek = () => {
    const cur = currentWeekDefaults();
    setWeekStart(cur.start);
    setWeekEnd(cur.end);
  };

  const onGenerate = async () => {
    if (!student) {
      toast('Select a student first', 'error');
      return;
    }
    if (!observations.trim()) {
      toast('Add teacher notes before generating', 'error');
      return;
    }

    setGenerating(true);
    try {
      const previousSummaries = useContinuity
        ? summaries
            .filter((s) => s.studentId === student.id)
            .slice(0, 3)
            .map((s) => ({
              weekLabel: s.weekLabel,
              bodyText: s.bodyText,
              highlights: s.highlights || [],
            }))
        : [];

      const res = await fetch('/api/generate-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: student.studentName,
          parentName: student.parentName,
          className: student.className,
          ageGroup: student.ageGroup,
          notes: student.notes,
          weekLabel,
          observations,
          tone,
          length,
          language: config.language,
          customGuidelines: config.customGuidelines,
          previousSummaries,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Generation failed');
      }

      setBodyText(data.body || '');
      setAiSubject(data.subject || '');
      setSubjectMode('ai');
      setHighlights(Array.isArray(data.highlights) ? data.highlights : []);
      toast('Weekly summary generated');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const onCopy = async (text: string, label: string) => {
    const ok = await copyText(text);
    toast(ok ? `${label} copied` : 'Copy failed', ok ? 'success' : 'error');
  };

  const onSave = async () => {
    if (!student) {
      toast('Select a student first', 'error');
      return;
    }
    if (!bodyText.trim()) {
      toast('Generate or write a body before saving', 'error');
      return;
    }

    setSaving(true);
    try {
      const fullMessage = buildFullMessage({
        subject,
        header: headerText,
        body: bodyText,
        footer: footerText,
        includeSubject: true,
      });

      await addSummary({
        studentId: student.id,
        studentNameSnapshot: student.studentName,
        classNameSnapshot: student.className,
        parentNameSnapshot: student.parentName,
        weekLabel,
        weekStart,
        weekEnd,
        observations,
        subject,
        headerText,
        bodyText,
        footerText,
        fullMessage,
        highlights,
        tone,
        length,
      });
      toast('Saved to history');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.95fr)]">
      {/* Left column */}
      <div className="space-y-5">
        <section className="card p-5">
          <label className="label">Student</label>
          <select
            className="field"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          >
            <option value="">Select student…</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentName} — {s.className}
              </option>
            ))}
          </select>

          {student ? (
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-ink-50/80 p-3 text-xs sm:grid-cols-4">
              <div>
                <div className="text-ink-400">Parent</div>
                <div className="font-medium text-ink-800">{student.parentName}</div>
              </div>
              <div>
                <div className="text-ink-400">Class</div>
                <div className="font-medium text-ink-800">{student.className}</div>
              </div>
              <div>
                <div className="text-ink-400">Age group</div>
                <div className="font-medium text-ink-800">
                  {student.ageGroup || '—'}
                </div>
              </div>
              <div>
                <div className="text-ink-400">Saved reports</div>
                <div className="font-medium text-ink-800">{reportCount}</div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="label !mb-0">Week covered ($week)</label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="btn-ghost !px-2"
                onClick={() => stepWeek(-1)}
                title="Previous week"
              >
                <ChevronLeft size={16} />
              </button>
              <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={goThisWeek}>
                This week
              </button>
              <button
                type="button"
                className="btn-ghost !px-2"
                onClick={() => stepWeek(1)}
                title="Next week"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Start date</label>
              <input
                type="date"
                className="field"
                value={weekStart}
                onChange={(e) => setWeekStart(e.target.value)}
              />
            </div>
            <div>
              <label className="label">End date</label>
              <input
                type="date"
                className="field"
                value={weekEnd}
                onChange={(e) => setWeekEnd(e.target.value)}
              />
            </div>
          </div>
          <p className="mt-2 text-sm font-medium text-sprout-700">{weekLabel}</p>
        </section>

        <section className="card p-5">
          <label className="label">Teacher&apos;s notes</label>
          <textarea
            className="field min-h-44 resize-y"
            placeholder="Jot down weekly classroom observations, moments of growth, social notes, milestones…"
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
          />

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Tone</label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['warm', 'Warm'],
                    ['professional', 'Concise'],
                    ['milestone', 'Milestone'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                      tone === value
                        ? 'bg-sprout-600 text-white ring-sprout-600'
                        : 'bg-white text-ink-600 ring-ink-200 hover:bg-ink-50'
                    }`}
                    onClick={() => setTone(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Length</label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['short', 'Short'],
                    ['medium', 'Medium'],
                    ['detailed', 'Detailed'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                      length === value
                        ? 'bg-sprout-600 text-white ring-sprout-600'
                        : 'bg-white text-ink-600 ring-ink-200 hover:bg-ink-50'
                    }`}
                    onClick={() => setLength(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="mt-4 flex items-start gap-2 text-sm text-ink-600">
            <input
              type="checkbox"
              className="mt-1"
              checked={useContinuity}
              onChange={(e) => setUseContinuity(e.target.checked)}
            />
            <span>
              Include this student&apos;s recent saved summaries as continuity context for Gemini
            </span>
          </label>

          <button
            type="button"
            className="btn-primary mt-5 w-full py-2.5"
            disabled={generating}
            onClick={() => void onGenerate()}
          >
            {generating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {generating ? 'Generating…' : 'Generate Weekly Summary'}
          </button>
        </section>

        {lastSummary ? (
          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-ink-900">
                  Last week&apos;s history
                </h3>
                <p className="text-xs text-ink-400">
                  {lastSummary.weekLabel} · saved{' '}
                  {toInputDate(new Date(lastSummary.createdAt))}
                </p>
              </div>
            </div>
            {lastSummary.highlights?.length ? (
              <ul className="mt-3 space-y-1.5">
                {lastSummary.highlights.map((h) => (
                  <li
                    key={h}
                    className="rounded-lg bg-sprout-50 px-3 py-1.5 text-sm text-sprout-900"
                  >
                    {h}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 line-clamp-4 text-sm text-ink-600">{lastSummary.bodyText}</p>
            )}
            <button
              type="button"
              className="btn-ghost mt-3 !px-0 text-xs"
              onClick={() => setShowLastNotes((v) => !v)}
            >
              {showLastNotes ? 'Hide raw teacher notes' : 'View last week’s raw teacher notes'}
            </button>
            {showLastNotes ? (
              <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-ink-50 p-3 text-xs text-ink-600">
                {lastSummary.observations || 'No notes saved.'}
              </pre>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Right column */}
      <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
        <section className="card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="label !mb-0">Subject</label>
            <div className="flex gap-1 rounded-lg bg-ink-50 p-1">
              <button
                type="button"
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  subjectMode === 'template'
                    ? 'bg-white text-ink-800 shadow-sm'
                    : 'text-ink-500'
                }`}
                onClick={() => setSubjectMode('template')}
              >
                Config template
              </button>
              <button
                type="button"
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  subjectMode === 'ai' ? 'bg-white text-ink-800 shadow-sm' : 'text-ink-500'
                }`}
                onClick={() => setSubjectMode('ai')}
              >
                AI suggested
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              className="field"
              value={subjectMode === 'ai' ? aiSubject : templateSubject}
              onChange={(e) => {
                if (subjectMode === 'ai') setAiSubject(e.target.value);
                else setTemplateSubject(e.target.value);
              }}
              placeholder="Subject line"
            />
            <button
              type="button"
              className="btn-secondary shrink-0"
              onClick={() => void onCopy(subject, 'Subject')}
            >
              <ClipboardCopy size={16} />
              Copy
            </button>
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <div>
            <label className="label">Header</label>
            <textarea
              className="field min-h-16"
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Summary body</label>
            <textarea
              className="field min-h-52"
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Generated body appears here (without header/footer)…"
            />
          </div>
          {highlights.length > 0 ? (
            <div>
              <label className="label">Key highlights</label>
              <div className="flex flex-wrap gap-2">
                {highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-md bg-ink-50 px-2 py-1 text-xs text-ink-700 ring-1 ring-ink-200"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          <div>
            <label className="label">Footer</label>
            <textarea
              className="field min-h-20"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
            />
          </div>
        </section>

        <section className="card p-5">
          <label className="label">Final copy-paste preview</label>
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-ink-100 bg-ink-50/70 p-3 text-sm leading-relaxed text-ink-700">
            {preview || 'Preview will appear once you fill subject, header, body, and footer.'}
          </pre>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => void onCopy(preview, 'Full draft')}
            >
              <ClipboardCopy size={16} />
              Copy Full Draft
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void onCopy(previewNoSubject, 'Draft without subject')}
            >
              Copy without subject
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={saving}
              onClick={() => void onSave()}
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving…' : 'Save to History'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
