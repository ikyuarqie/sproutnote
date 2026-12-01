import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../components/ui/Toast';
import { applyTemplate, buildFullMessage, buildVars } from '../lib/templates';
import { currentWeekDefaults } from '../lib/week';
import { DEFAULT_CONFIG, type LengthOption, type MessageConfig as Config, type ToneOption } from '../types';

const VARS = ['$parent_name', '$kid_name', '$class_name', '$week'] as const;

type TemplateField = 'subjectTemplate' | 'headerTemplate' | 'footerTemplate';

export function MessageConfig() {
  const { config, saveConfig, students } = useData();
  const { toast } = useToast();
  const [form, setForm] = useState<Config>(config);
  const [saving, setSaving] = useState(false);
  const [activeField, setActiveField] = useState<TemplateField>('subjectTemplate');

  useEffect(() => {
    setForm(config);
  }, [config]);

  const sampleStudent = students[0] || {
    studentName: 'Mia Thompson',
    parentName: 'Jordan Thompson',
    className: 'Sunflower Room',
  };

  const weekLabel = currentWeekDefaults().label;

  const preview = useMemo(() => {
    const vars = buildVars(sampleStudent, weekLabel);
    const subject = applyTemplate(form.subjectTemplate, vars);
    const header = applyTemplate(form.headerTemplate, vars);
    const footer = applyTemplate(form.footerTemplate, vars);
    const body =
      'Mia had a wonderful week exploring collaborative play and focused art time. She invited friends into her garden shop game and practiced patient turn-taking at circle.';
    return buildFullMessage({
      subject,
      header,
      body,
      footer,
      includeSubject: form.includeSubjectInCopy,
    });
  }, [form, sampleStudent, weekLabel]);

  const insertVar = (token: string) => {
    setForm((f) => ({
      ...f,
      [activeField]: `${f[activeField]}${token}`,
    }));
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await saveConfig(form);
      toast('Configuration saved');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onReset = () => {
    setForm((f) => ({
      ...f,
      ...DEFAULT_CONFIG,
      teacherId: f.teacherId,
      updatedAt: Date.now(),
    }));
    toast('Defaults restored (not saved yet)', 'info');
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-ink-900">
              Message templates
            </h2>
            <div className="flex flex-wrap gap-1">
              {VARS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="rounded-md bg-sprout-50 px-2 py-1 font-mono text-[11px] font-semibold text-sprout-800 ring-1 ring-sprout-200 hover:bg-sprout-100"
                  onClick={() => insertVar(v)}
                  title={`Insert ${v} into ${activeField}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Subject template</label>
              <textarea
                className="field min-h-16"
                value={form.subjectTemplate}
                onFocus={() => setActiveField('subjectTemplate')}
                onChange={(e) =>
                  setForm((f) => ({ ...f, subjectTemplate: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="label">Header template</label>
              <textarea
                className="field min-h-16"
                value={form.headerTemplate}
                onFocus={() => setActiveField('headerTemplate')}
                onChange={(e) =>
                  setForm((f) => ({ ...f, headerTemplate: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="label">Footer template</label>
              <textarea
                className="field min-h-24"
                value={form.footerTemplate}
                onFocus={() => setActiveField('footerTemplate')}
                onChange={(e) =>
                  setForm((f) => ({ ...f, footerTemplate: e.target.value }))
                }
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                checked={form.includeSubjectInCopy}
                onChange={(e) =>
                  setForm((f) => ({ ...f, includeSubjectInCopy: e.target.checked }))
                }
              />
              Include “Subject: …” line at the top of full copy-paste
            </label>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-display text-lg font-semibold text-ink-900">
            Gemini defaults
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Default tone</label>
              <select
                className="field"
                value={form.defaultTone}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    defaultTone: e.target.value as ToneOption,
                  }))
                }
              >
                <option value="warm">Warm</option>
                <option value="professional">Professional / Concise</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
            <div>
              <label className="label">Default length</label>
              <select
                className="field"
                value={form.defaultLength}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    defaultLength: e.target.value as LengthOption,
                  }))
                }
              >
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Language</label>
              <input
                className="field"
                list="language-options"
                value={form.language}
                onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                placeholder="English"
              />
              <datalist id="language-options">
                <option value="English" />
                <option value="Bahasa Indonesia" />
                <option value="Spanish" />
                <option value="Mandarin" />
                <option value="French" />
                <option value="Japanese" />
              </datalist>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Custom guidelines (optional)</label>
              <textarea
                className="field min-h-28"
                value={form.customGuidelines || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, customGuidelines: e.target.value }))
                }
                placeholder="e.g. Avoid medical claims; mention outdoor play when relevant; keep sentences short for WhatsApp."
              />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={saving} onClick={() => void onSave()}>
            <Save size={16} />
            {saving ? 'Saving…' : 'Save Configuration'}
          </button>
          <button type="button" className="btn-secondary" onClick={onReset}>
            <RotateCcw size={16} />
            Reset Defaults
          </button>
        </div>
      </div>

      <aside className="card h-fit p-5 xl:sticky xl:top-4">
        <h2 className="font-display text-lg font-semibold text-ink-900">
          Live draft preview
        </h2>
        <p className="mt-1 text-xs text-ink-400">
          Using {sampleStudent.studentName} · {weekLabel}
        </p>
        <pre className="mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-xl border border-ink-100 bg-ink-50/80 p-4 text-sm leading-relaxed text-ink-700">
          {preview}
        </pre>
      </aside>
    </div>
  );
}
