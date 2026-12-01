import type {
  ClassRecord,
  StudentRecord,
  SummaryRecord,
  MessageConfig,
} from '../types';
import { DEFAULT_CONFIG } from '../types';

const KEYS = {
  classes: 'sproutnote.classes',
  students: 'sproutnote.students',
  summaries: 'sproutnote.summaries',
  config: 'sproutnote.config',
  demoUser: 'sproutnote.demoUser',
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export const LOCAL_TEACHER_ID = 'local-demo-teacher';

export function localListClasses(): ClassRecord[] {
  return read<ClassRecord[]>(KEYS.classes, []).sort((a, b) =>
    a.className.localeCompare(b.className),
  );
}

export function localCreateClass(
  data: Pick<ClassRecord, 'className' | 'ageGroup' | 'teachersLabel'>,
): ClassRecord {
  const now = Date.now();
  const record: ClassRecord = {
    id: uid('class'),
    teacherId: LOCAL_TEACHER_ID,
    className: data.className.trim(),
    ageGroup: data.ageGroup?.trim() || '',
    teachersLabel: data.teachersLabel?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };
  const all = localListClasses();
  all.push(record);
  write(KEYS.classes, all);
  return record;
}

export function localUpdateClass(
  classId: string,
  data: Partial<Pick<ClassRecord, 'className' | 'ageGroup' | 'teachersLabel'>>,
  previousName?: string,
) {
  const all = localListClasses();
  const idx = all.findIndex((c) => c.id === classId);
  if (idx < 0) return;
  all[idx] = {
    ...all[idx],
    ...data,
    className: data.className?.trim() ?? all[idx].className,
    ageGroup: data.ageGroup?.trim() ?? all[idx].ageGroup,
    teachersLabel: data.teachersLabel?.trim() ?? all[idx].teachersLabel,
    updatedAt: Date.now(),
  };
  write(KEYS.classes, all);

  if (data.className && previousName && data.className.trim() !== previousName) {
    const students = localListStudents().map((s) =>
      s.className === previousName
        ? {
            ...s,
            className: data.className!.trim(),
            classId,
            updatedAt: Date.now(),
          }
        : s,
    );
    write(KEYS.students, students);
  }
}

export function localDeleteClass(classId: string) {
  write(
    KEYS.classes,
    localListClasses().filter((c) => c.id !== classId),
  );
}

export function localListStudents(): StudentRecord[] {
  return read<StudentRecord[]>(KEYS.students, []).sort((a, b) =>
    a.studentName.localeCompare(b.studentName),
  );
}

export function localCreateStudent(
  data: Omit<StudentRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>,
): StudentRecord {
  const now = Date.now();
  const record: StudentRecord = {
    id: uid('student'),
    teacherId: LOCAL_TEACHER_ID,
    studentName: data.studentName.trim(),
    className: data.className.trim(),
    classId: data.classId || '',
    parentName: data.parentName.trim(),
    ageGroup: data.ageGroup?.trim() || '',
    notes: data.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };
  const all = localListStudents();
  all.push(record);
  write(KEYS.students, all);
  return record;
}

export function localUpdateStudent(
  studentId: string,
  data: Partial<
    Omit<StudentRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>
  >,
) {
  const all = localListStudents();
  const idx = all.findIndex((s) => s.id === studentId);
  if (idx < 0) return;
  all[idx] = { ...all[idx], ...data, updatedAt: Date.now() };
  write(KEYS.students, all);
}

export function localDeleteStudent(studentId: string) {
  write(
    KEYS.students,
    localListStudents().filter((s) => s.id !== studentId),
  );
}

export function localListSummaries(): SummaryRecord[] {
  return read<SummaryRecord[]>(KEYS.summaries, []).sort(
    (a, b) => b.createdAt - a.createdAt,
  );
}

export function localCreateSummary(
  data: Omit<SummaryRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>,
): SummaryRecord {
  const now = Date.now();
  const record: SummaryRecord = {
    id: uid('summary'),
    teacherId: LOCAL_TEACHER_ID,
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  const all = localListSummaries();
  all.unshift(record);
  write(KEYS.summaries, all);
  return record;
}

export function localUpdateSummary(
  summaryId: string,
  data: Partial<SummaryRecord>,
) {
  const all = localListSummaries();
  const idx = all.findIndex((s) => s.id === summaryId);
  if (idx < 0) return;
  all[idx] = { ...all[idx], ...data, updatedAt: Date.now() };
  write(KEYS.summaries, all);
}

export function localDeleteSummary(summaryId: string) {
  write(
    KEYS.summaries,
    localListSummaries().filter((s) => s.id !== summaryId),
  );
}

export function localGetConfig(): MessageConfig {
  return {
    teacherId: LOCAL_TEACHER_ID,
    ...DEFAULT_CONFIG,
    ...read<Partial<MessageConfig>>(KEYS.config, {}),
    updatedAt: Date.now(),
  };
}

export function localSaveConfig(config: MessageConfig) {
  write(KEYS.config, { ...config, updatedAt: Date.now() });
}

export function localSeedSample() {
  if (localListClasses().length > 0 || localListStudents().length > 0) return;

  const sunflower = localCreateClass({
    className: 'Sunflower Room',
    ageGroup: '4–5 years',
    teachersLabel: 'Ms. Rivera & Ms. Chen',
  });
  const oak = localCreateClass({
    className: 'Oak Room',
    ageGroup: '5–6 years',
    teachersLabel: 'Mr. Patel',
  });

  const mia = localCreateStudent({
    studentName: 'Mia Thompson',
    className: sunflower.className,
    classId: sunflower.id,
    parentName: 'Jordan Thompson',
    ageGroup: sunflower.ageGroup,
    notes: 'Loves painting and storytelling; working on turn-taking.',
  });
  localCreateStudent({
    studentName: 'Leo Park',
    className: sunflower.className,
    classId: sunflower.id,
    parentName: 'Sam Park',
    ageGroup: sunflower.ageGroup,
    notes: 'Curious about bugs and outdoor exploration.',
  });
  localCreateStudent({
    studentName: 'Ava Nguyen',
    className: oak.className,
    classId: oak.id,
    parentName: 'Chris Nguyen',
    ageGroup: oak.ageGroup,
    notes: 'Strong early reader; enjoys peer mentoring.',
  });

  const weekLabel = 'Mar 3 – Mar 7, 2025';
  const headerText = 'Dear Jordan Thompson,';
  const bodyText = `Mia had a wonderful week in the Sunflower Room. She dove into our painting center with real focus, mixing colors carefully and narrating little stories about each piece as she worked.

During circle time, Mia practiced waiting for her turn and offered kind words when a friend shared news. Outdoors, she helped organize a small “garden shop” game and invited two classmates to join — a lovely stretch in cooperative play.

We’re so proud of how thoughtfully Mia is growing as both an artist and a friend.`;
  const footerText = 'Warm regards,\nFrom Sunflower Room Teachers.';
  const subject = `Weekly Development Update for Mia Thompson (${weekLabel})`;

  localCreateSummary({
    studentId: mia.id,
    studentNameSnapshot: mia.studentName,
    classNameSnapshot: mia.className,
    parentNameSnapshot: mia.parentName,
    weekLabel,
    weekStart: '2025-03-03',
    weekEnd: '2025-03-07',
    observations:
      'Mia painted for a long stretch, mixed colors, told stories about her art. Waited for turn at circle, complimented a friend. Started a garden shop game outside and invited peers.',
    subject,
    headerText,
    bodyText,
    footerText,
    fullMessage: `Subject: ${subject}\n\n${headerText}\n\n${bodyText}\n\n${footerText}`,
    highlights: [
      'Focused painting & storytelling',
      'Stronger turn-taking at circle',
      'Initiated cooperative outdoor play',
    ],
    tone: 'warm',
    length: 'medium',
  });
}

export function isLocalDemoSignedIn() {
  return localStorage.getItem(KEYS.demoUser) === '1';
}

export function localSignInDemo() {
  localStorage.setItem(KEYS.demoUser, '1');
}

export function localSignOutDemo() {
  localStorage.removeItem(KEYS.demoUser);
}
