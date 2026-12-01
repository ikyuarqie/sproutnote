import { useEffect, useMemo, useState } from 'react';
import {
  FilePenLine,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { format } from 'date-fns';
import { useData } from '../context/DataContext';
import { MetricsBar } from '../components/ui/MetricsBar';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import type { StudentRecord } from '../types';

interface StudentRosterProps {
  initialClassFilter?: string;
  onWriteSummary: (studentId: string) => void;
  onViewHistory: (studentId: string) => void;
}

const emptyForm = {
  studentName: '',
  className: '',
  classId: '',
  parentName: '',
  ageGroup: '',
  notes: '',
  newClassName: '',
  creatingNewClass: false,
};

export function StudentRoster({
  initialClassFilter = '',
  onWriteSummary,
  onViewHistory,
}: StudentRosterProps) {
  const {
    classes,
    students,
    summaries,
    addClass,
    addStudent,
    editStudent,
    removeStudent,
    loadSampleClassroom,
  } = useData();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState(initialClassFilter || 'all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (initialClassFilter) setClassFilter(initialClassFilter);
  }, [initialClassFilter]);

  const classNames = useMemo(() => {
    const fromMaster = classes.map((c) => c.className);
    const fromStudents = students.map((s) => s.className);
    return Array.from(new Set([...fromMaster, ...fromStudents])).sort();
  }, [classes, students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'all' && s.className !== classFilter) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q)
      );
    });
  }, [students, query, classFilter]);

  const statsFor = (studentId: string) => {
    const list = summaries.filter((s) => s.studentId === studentId);
    const last = list[0];
    return {
      count: list.length,
      lastDate: last ? format(last.createdAt, 'MMM d, yyyy') : '—',
    };
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (record: StudentRecord) => {
    setEditing(record);
    setForm({
      studentName: record.studentName,
      className: record.className,
      classId: record.classId || '',
      parentName: record.parentName,
      ageGroup: record.ageGroup || '',
      notes: record.notes || '',
      newClassName: '',
      creatingNewClass: false,
    });
    setModalOpen(true);
  };

  const onClassSelect = (value: string) => {
    if (value === '__new__') {
      setForm((f) => ({
        ...f,
        className: '',
        classId: '',
        newClassName: '',
        creatingNewClass: true,
      }));
      return;
    }
    const match = classes.find((c) => c.id === value || c.className === value);
    setForm((f) => ({
      ...f,
      className: match?.className || value,
      classId: match?.id || '',
      ageGroup: f.ageGroup || match?.ageGroup || '',
      newClassName: '',
      creatingNewClass: false,
    }));
  };

  const onSave = async () => {
    if (!form.studentName.trim() || !form.parentName.trim()) {
      toast('Student and parent names are required', 'error');
      return;
    }

    setSaving(true);
    try {
      let className = form.className.trim();
      let classId = form.classId;
      let ageGroup = form.ageGroup.trim();

      if (!className && form.newClassName.trim()) {
        const created = await addClass({
          className: form.newClassName.trim(),
          ageGroup,
          teachersLabel: '',
        });
        className = created.className;
        classId = created.id;
        if (!ageGroup) ageGroup = created.ageGroup || '';
      }

      if (!className) {
        toast('Select or create a class', 'error');
        setSaving(false);
        return;
      }

      const payload = {
        studentName: form.studentName.trim(),
        className,
        classId,
        parentName: form.parentName.trim(),
        ageGroup,
        notes: form.notes.trim(),
      };

      if (editing) {
        await editStudent(editing.id, payload);
        toast('Student updated');
      } else {
        await addStudent(payload);
        toast('Student added');
      }
      setModalOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (record: StudentRecord) => {
    if (!window.confirm(`Remove ${record.studentName} from the roster?`)) return;
    try {
      await removeStudent(record.id);
      toast('Student removed');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const onSeed = async () => {
    setSeeding(true);
    try {
      await loadSampleClassroom();
      toast('Sample classroom loaded');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Seed failed', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      <MetricsBar
        items={[
          { label: 'Students', value: students.length },
          { label: 'Classes Represented', value: classNames.length },
          { label: 'Summaries Saved', value: summaries.length },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            className="field pl-9"
            placeholder="Search child, class, or parent…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} />
          Add Student
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            classFilter === 'all'
              ? 'bg-sprout-600 text-white'
              : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50'
          }`}
          onClick={() => setClassFilter('all')}
        >
          All
        </button>
        {classNames.map((name) => (
          <button
            key={name}
            type="button"
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              classFilter === name
                ? 'bg-sprout-600 text-white'
                : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50'
            }`}
            onClick={() => setClassFilter(name)}
          >
            {name}
          </button>
        ))}
      </div>

      {students.length === 0 ? (
        <EmptyState
          title="Your roster is empty"
          description="Add students manually, or load a sample classroom with classes, children, and a previous weekly summary."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-primary" onClick={openCreate}>
                <Plus size={16} />
                Add Student
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={seeding}
                onClick={() => void onSeed()}
              >
                {seeding ? 'Loading…' : 'Load Sample Classroom'}
              </button>
            </div>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matches"
          description="Try another search or class filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Class</th>
                <th>Parent</th>
                <th>Age</th>
                <th>Reports</th>
                <th>Last report</th>
                <th className="w-40">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const stats = statsFor(s.id);
                return (
                  <tr key={s.id}>
                    <td>
                      <div className="font-medium text-ink-900">{s.studentName}</div>
                      {s.notes ? (
                        <div className="mt-0.5 line-clamp-1 text-xs text-ink-400">{s.notes}</div>
                      ) : null}
                    </td>
                    <td className="text-ink-600">{s.className}</td>
                    <td className="text-ink-600">{s.parentName}</td>
                    <td className="text-ink-600">{s.ageGroup || '—'}</td>
                    <td className="font-medium text-ink-800">{stats.count}</td>
                    <td className="text-ink-600">{stats.lastDate}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          className="btn-ghost !p-2"
                          title="Write Summary"
                          onClick={() => onWriteSummary(s.id)}
                        >
                          <FilePenLine size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !p-2"
                          title="View History"
                          onClick={() => onViewHistory(s.id)}
                        >
                          <History size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !p-2"
                          title="Edit"
                          onClick={() => openEdit(s)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !p-2 text-red-600"
                          title="Delete"
                          onClick={() => void onDelete(s)}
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
        title={editing ? 'Edit Student' : 'Add Student'}
        onClose={() => setModalOpen(false)}
        wide
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Student name ($kid_name)</label>
            <input
              className="field"
              value={form.studentName}
              onChange={(e) => setForm((f) => ({ ...f, studentName: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Parent name ($parent_name)</label>
            <input
              className="field"
              value={form.parentName}
              onChange={(e) => setForm((f) => ({ ...f, parentName: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Class ($class_name)</label>
            <select
              className="field"
              value={
                form.creatingNewClass
                  ? '__new__'
                  : form.className
                    ? classes.find((c) => c.className === form.className)?.id || form.className
                    : ''
              }
              onChange={(e) => onClassSelect(e.target.value)}
            >
              <option value="">Select class…</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className}
                </option>
              ))}
              <option value="__new__">+ New class</option>
            </select>
            {form.creatingNewClass ? (
              <input
                className="field mt-2"
                placeholder="New class name"
                value={form.newClassName}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    newClassName: e.target.value,
                    className: '',
                    creatingNewClass: true,
                  }))
                }
              />
            ) : null}
          </div>
          <div>
            <label className="label">Age group (optional)</label>
            <input
              className="field"
              value={form.ageGroup}
              onChange={(e) => setForm((f) => ({ ...f, ageGroup: e.target.value }))}
              placeholder="Auto-filled from class when empty"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Ongoing notes (optional)</label>
            <textarea
              className="field min-h-24"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Interests, context, goals…"
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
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
      </Modal>
    </div>
  );
}
