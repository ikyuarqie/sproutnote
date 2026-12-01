import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type {
  ClassRecord,
  StudentRecord,
  SummaryRecord,
  MessageConfig,
} from '../types';
import { DEFAULT_CONFIG } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !String(firebaseConfig.apiKey).includes('your_'),
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

export const auth = app ? getAuth(app) : null;
export const googleProvider = new GoogleAuthProvider();

export function subscribeToAuth(callback: (user: User | null) => void) {
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  if (!auth) throw new Error('Firebase is not configured.');
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}

function requireDb(): Firestore {
  if (!db) throw new Error('Firestore is not configured.');
  return db;
}

// ── Classes ──────────────────────────────────────────────

export async function listClasses(teacherId: string): Promise<ClassRecord[]> {
  const snap = await getDocs(
    query(
      collection(requireDb(), 'classes'),
      where('teacherId', '==', teacherId),
      orderBy('className'),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ClassRecord);
}

export async function createClass(
  teacherId: string,
  data: Pick<ClassRecord, 'className' | 'ageGroup' | 'teachersLabel'>,
): Promise<ClassRecord> {
  const now = Date.now();
  const payload = {
    teacherId,
    className: data.className.trim(),
    ageGroup: data.ageGroup?.trim() || '',
    teachersLabel: data.teachersLabel?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };
  const ref = await addDoc(collection(requireDb(), 'classes'), payload);
  return { id: ref.id, ...payload };
}

export async function updateClass(
  classId: string,
  teacherId: string,
  data: Partial<Pick<ClassRecord, 'className' | 'ageGroup' | 'teachersLabel'>>,
  previousName?: string,
): Promise<void> {
  const database = requireDb();
  const updates: Record<string, unknown> = {
    updatedAt: Date.now(),
  };
  if (data.className !== undefined) updates.className = data.className.trim();
  if (data.ageGroup !== undefined) updates.ageGroup = data.ageGroup.trim();
  if (data.teachersLabel !== undefined) {
    updates.teachersLabel = data.teachersLabel.trim();
  }

  await updateDoc(doc(database, 'classes', classId), updates);

  // Sync renamed class across students
  if (
    data.className &&
    previousName &&
    data.className.trim() !== previousName.trim()
  ) {
    const studentsSnap = await getDocs(
      query(
        collection(database, 'students'),
        where('teacherId', '==', teacherId),
        where('className', '==', previousName),
      ),
    );
    if (!studentsSnap.empty) {
      const batch = writeBatch(database);
      studentsSnap.docs.forEach((s) => {
        batch.update(s.ref, {
          className: data.className!.trim(),
          classId,
          updatedAt: Date.now(),
        });
      });
      await batch.commit();
    }
  }
}

export async function deleteClass(classId: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'classes', classId));
}

// ── Students ─────────────────────────────────────────────

export async function listStudents(teacherId: string): Promise<StudentRecord[]> {
  const snap = await getDocs(
    query(
      collection(requireDb(), 'students'),
      where('teacherId', '==', teacherId),
      orderBy('studentName'),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as StudentRecord);
}

export async function createStudent(
  teacherId: string,
  data: Omit<StudentRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>,
): Promise<StudentRecord> {
  const now = Date.now();
  const payload = {
    teacherId,
    studentName: data.studentName.trim(),
    className: data.className.trim(),
    classId: data.classId || '',
    parentName: data.parentName.trim(),
    ageGroup: data.ageGroup?.trim() || '',
    notes: data.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };
  const ref = await addDoc(collection(requireDb(), 'students'), payload);
  return { id: ref.id, ...payload };
}

export async function updateStudent(
  studentId: string,
  data: Partial<
    Omit<StudentRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>
  >,
): Promise<void> {
  const updates: Record<string, unknown> = { updatedAt: Date.now() };
  (Object.keys(data) as Array<keyof typeof data>).forEach((key) => {
    const value = data[key];
    if (value !== undefined) {
      updates[key] = typeof value === 'string' ? value.trim() : value;
    }
  });
  await updateDoc(doc(requireDb(), 'students', studentId), updates);
}

export async function deleteStudent(studentId: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'students', studentId));
}

// ── Summaries ────────────────────────────────────────────

export async function listSummaries(teacherId: string): Promise<SummaryRecord[]> {
  const snap = await getDocs(
    query(
      collection(requireDb(), 'summaries'),
      where('teacherId', '==', teacherId),
      orderBy('createdAt', 'desc'),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SummaryRecord);
}

export async function listSummariesForStudent(
  teacherId: string,
  studentId: string,
): Promise<SummaryRecord[]> {
  const snap = await getDocs(
    query(
      collection(requireDb(), 'summaries'),
      where('teacherId', '==', teacherId),
      where('studentId', '==', studentId),
      orderBy('createdAt', 'desc'),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SummaryRecord);
}

export async function createSummary(
  teacherId: string,
  data: Omit<SummaryRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>,
): Promise<SummaryRecord> {
  const now = Date.now();
  const payload = { ...data, teacherId, createdAt: now, updatedAt: now };
  const ref = await addDoc(collection(requireDb(), 'summaries'), payload);
  return { id: ref.id, ...payload };
}

export async function updateSummary(
  summaryId: string,
  data: Partial<
    Pick<
      SummaryRecord,
      | 'subject'
      | 'headerText'
      | 'bodyText'
      | 'footerText'
      | 'fullMessage'
      | 'highlights'
      | 'observations'
      | 'weekLabel'
    >
  >,
): Promise<void> {
  await updateDoc(doc(requireDb(), 'summaries', summaryId), {
    ...data,
    updatedAt: Date.now(),
  });
}

export async function deleteSummary(summaryId: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'summaries', summaryId));
}

// ── Config ───────────────────────────────────────────────

export async function getConfig(teacherId: string): Promise<MessageConfig> {
  const ref = doc(requireDb(), 'configs', teacherId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return {
      teacherId,
      ...DEFAULT_CONFIG,
      updatedAt: Date.now(),
    };
  }
  return { teacherId, ...DEFAULT_CONFIG, ...snap.data() } as MessageConfig;
}

export async function saveConfig(config: MessageConfig): Promise<void> {
  const { teacherId, ...rest } = config;
  await setDoc(doc(requireDb(), 'configs', teacherId), {
    ...rest,
    updatedAt: Date.now(),
  });
}

// ── Sample seed ──────────────────────────────────────────

export async function seedSampleClassroom(teacherId: string): Promise<void> {
  const sunflower = await createClass(teacherId, {
    className: 'Sunflower Room',
    ageGroup: '4–5 years',
    teachersLabel: 'Ms. Rivera & Ms. Chen',
  });
  const oak = await createClass(teacherId, {
    className: 'Oak Room',
    ageGroup: '5–6 years',
    teachersLabel: 'Mr. Patel',
  });

  const mia = await createStudent(teacherId, {
    studentName: 'Mia Thompson',
    className: sunflower.className,
    classId: sunflower.id,
    parentName: 'Jordan Thompson',
    ageGroup: sunflower.ageGroup,
    notes: 'Loves painting and storytelling; working on turn-taking.',
  });
  await createStudent(teacherId, {
    studentName: 'Leo Park',
    className: sunflower.className,
    classId: sunflower.id,
    parentName: 'Sam Park',
    ageGroup: sunflower.ageGroup,
    notes: 'Curious about bugs and outdoor exploration.',
  });
  await createStudent(teacherId, {
    studentName: 'Ava Nguyen',
    className: oak.className,
    classId: oak.id,
    parentName: 'Chris Nguyen',
    ageGroup: oak.ageGroup,
    notes: 'Strong early reader; enjoys peer mentoring.',
  });

  const weekLabel = 'Mar 3 – Mar 7, 2025';
  const headerText = `Dear Jordan Thompson,`;
  const bodyText = `Mia had a wonderful week in the Sunflower Room. She dove into our painting center with real focus, mixing colors carefully and narrating little stories about each piece as she worked.

During circle time, Mia practiced waiting for her turn and offered kind words when a friend shared news. Outdoors, she helped organize a small “garden shop” game and invited two classmates to join — a lovely stretch in cooperative play.

We’re so proud of how thoughtfully Mia is growing as both an artist and a friend.`;
  const footerText = `Warm regards,\nFrom Sunflower Room Teachers.`;
  const subject = `Weekly Development Update for Mia Thompson (${weekLabel})`;
  const fullMessage = `Subject: ${subject}\n\n${headerText}\n\n${bodyText}\n\n${footerText}`;

  await createSummary(teacherId, {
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
    fullMessage,
    highlights: [
      'Focused painting & storytelling',
      'Stronger turn-taking at circle',
      'Initiated cooperative outdoor play',
    ],
    tone: 'warm',
    length: 'medium',
  });
}
