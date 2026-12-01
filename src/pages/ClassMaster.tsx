import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { MetricsBar } from '../components/ui/MetricsBar';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import type { ClassRecord } from '../types';

interface ClassMasterProps {
  onJumpToStudents: (className: string) => void;
}

export function ClassMaster({ onJumpToStudents }: ClassMasterProps) {
  const { classes, students, summaries, addClass, editClass, removeClass } = useData();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClassRecord | null>(null);
  const [form, setForm] = useState({
    className: '',
    ageGroup: '',
    teachersLabel: '',
  });
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.className.toLowerCase().includes(q) ||
        (c.ageGroup || '').toLowerCase().includes(q) ||
        (c.teachersLabel || '').toLowerCase().includes(q),
    );
  }, [classes, query]);

  const studentCount = (className: string) =>
    students.filter((s) => s.className === className).length;

  const openCreate = () => {
    setEditing(null);
    setForm({ className: '', ageGroup: '', teachersLabel: '' });
    setModalOpen(true);
  };

  const openEdit = (record: ClassRecord) => {
    setEditing(record);
    setForm({
      className: record.className,
      ageGroup: record.ageGroup || '',
      teachersLabel: record.teachersLabel || '',
    });
    setModalOpen(true);
  };

  const onSave = async () => {
    if (!form.className.trim()) {
      toast('Class name is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await editClass(editing.id, form, editing.className);
        toast('Class updated');
      } else {
        await addClass(form);
        toast('Class added');
      }
      setModalOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (record: ClassRecord) => {
    const count = studentCount(record.className);
    const ok = window.confirm(
      count > 0
        ? `Delete “${record.className}”? ${count} student(s) still reference this class name.`
        : `Delete “${record.className}”?`,
    );
    if (!ok) return;
    try {
      await removeClass(record.id);
      toast('Class deleted');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <MetricsBar
        items={[
          { label: 'Total Classes', value: classes.length },
          { label: 'Assigned Students', value: students.length },
          { label: 'Weekly Summaries Logged', value: summaries.length },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            className="field pl-9"
            placeholder="Search classes, age groups, teachers…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} />
          Add Class
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No classes yet"
          description="Create your first class master record. Renaming a class will sync across assigned students."
          action={
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus size={16} />
              Add Class
            </button>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Class Name</th>
                <th>Age Group</th>
                <th>Teachers</th>
                <th>Students</th>
                <th className="w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const count = studentCount(c.className);
                return (
                  <tr key={c.id}>
                    <td className="font-medium text-ink-900">{c.className}</td>
                    <td className="text-ink-600">{c.ageGroup || '—'}</td>
                    <td className="text-ink-600">{c.teachersLabel || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="font-medium text-sprout-700 hover:underline"
                        onClick={() => onJumpToStudents(c.className)}
                      >
                        {count}
                      </button>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="btn-ghost !p-2"
                          onClick={() => openEdit(c)}
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !p-2 text-red-600"
                          onClick={() => void onDelete(c)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Class' : 'Add Class'}
        onClose={() => setModalOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Class name</label>
            <input
              className="field"
              value={form.className}
              onChange={(e) => setForm((f) => ({ ...f, className: e.target.value }))}
              placeholder="e.g. Sunflower Room"
            />
          </div>
          <div>
            <label className="label">Age group (optional)</label>
            <input
              className="field"
              value={form.ageGroup}
              onChange={(e) => setForm((f) => ({ ...f, ageGroup: e.target.value }))}
              placeholder="e.g. 4–5 years"
            />
          </div>
          <div>
            <label className="label">Teachers label (optional)</label>
            <input
              className="field"
              value={form.teachersLabel}
              onChange={(e) => setForm((f) => ({ ...f, teachersLabel: e.target.value }))}
              placeholder="e.g. Ms. Rivera & Ms. Chen"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={saving}
              onClick={() => void onSave()}
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
