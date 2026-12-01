import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ClassRecord,
  StudentRecord,
  SummaryRecord,
  MessageConfig,
} from '../types';
import { DEFAULT_CONFIG } from '../types';
import { useAuth } from './AuthContext';
import { isFirebaseConfigured } from '../lib/firebase';
import * as fb from '../lib/firebase';
import * as local from '../lib/localStore';

interface DataContextValue {
  classes: ClassRecord[];
  students: StudentRecord[];
  summaries: SummaryRecord[];
  config: MessageConfig;
  loading: boolean;
  refresh: () => Promise<void>;
  addClass: (
    data: Pick<ClassRecord, 'className' | 'ageGroup' | 'teachersLabel'>,
  ) => Promise<ClassRecord>;
  editClass: (
    classId: string,
    data: Partial<Pick<ClassRecord, 'className' | 'ageGroup' | 'teachersLabel'>>,
    previousName?: string,
  ) => Promise<void>;
  removeClass: (classId: string) => Promise<void>;
  addStudent: (
    data: Omit<StudentRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>,
  ) => Promise<StudentRecord>;
  editStudent: (
    studentId: string,
    data: Partial<
      Omit<StudentRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>
    >,
  ) => Promise<void>;
  removeStudent: (studentId: string) => Promise<void>;
  addSummary: (
    data: Omit<SummaryRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>,
  ) => Promise<SummaryRecord>;
  editSummary: (
    summaryId: string,
    data: Partial<SummaryRecord>,
  ) => Promise<void>;
  removeSummary: (summaryId: string) => Promise<void>;
  saveConfig: (config: MessageConfig) => Promise<void>;
  loadSampleClassroom: () => Promise<void>;
  summariesForStudent: (studentId: string) => SummaryRecord[];
  lastSummaryForStudent: (studentId: string) => SummaryRecord | undefined;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { teacherId, isDemo } = useAuth();
  const useCloud = isFirebaseConfigured && !isDemo && Boolean(teacherId);

  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [summaries, setSummaries] = useState<SummaryRecord[]>([]);
  const [config, setConfig] = useState<MessageConfig>({
    teacherId: teacherId || '',
    ...DEFAULT_CONFIG,
    updatedAt: Date.now(),
  });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!teacherId) {
      setClasses([]);
      setStudents([]);
      setSummaries([]);
      return;
    }
    setLoading(true);
    try {
      if (useCloud) {
        const [c, s, sum, cfg] = await Promise.all([
          fb.listClasses(teacherId),
          fb.listStudents(teacherId),
          fb.listSummaries(teacherId),
          fb.getConfig(teacherId),
        ]);
        setClasses(c);
        setStudents(s);
        setSummaries(sum);
        setConfig(cfg);
      } else {
        setClasses(local.localListClasses());
        setStudents(local.localListStudents());
        setSummaries(local.localListSummaries());
        setConfig(local.localGetConfig());
      }
    } finally {
      setLoading(false);
    }
  }, [teacherId, useCloud]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<DataContextValue>(() => {
    return {
      classes,
      students,
      summaries,
      config,
      loading,
      refresh,
      addClass: async (data) => {
        const created = useCloud
          ? await fb.createClass(teacherId!, data)
          : local.localCreateClass(data);
        await refresh();
        return created;
      },
      editClass: async (classId, data, previousName) => {
        if (useCloud) {
          await fb.updateClass(classId, teacherId!, data, previousName);
        } else {
          local.localUpdateClass(classId, data, previousName);
        }
        await refresh();
      },
      removeClass: async (classId) => {
        if (useCloud) await fb.deleteClass(classId);
        else local.localDeleteClass(classId);
        await refresh();
      },
      addStudent: async (data) => {
        const created = useCloud
          ? await fb.createStudent(teacherId!, data)
          : local.localCreateStudent(data);
        await refresh();
        return created;
      },
      editStudent: async (studentId, data) => {
        if (useCloud) await fb.updateStudent(studentId, data);
        else local.localUpdateStudent(studentId, data);
        await refresh();
      },
      removeStudent: async (studentId) => {
        if (useCloud) await fb.deleteStudent(studentId);
        else local.localDeleteStudent(studentId);
        await refresh();
      },
      addSummary: async (data) => {
        const created = useCloud
          ? await fb.createSummary(teacherId!, data)
          : local.localCreateSummary(data);
        await refresh();
        return created;
      },
      editSummary: async (summaryId, data) => {
        if (useCloud) await fb.updateSummary(summaryId, data);
        else local.localUpdateSummary(summaryId, data);
        await refresh();
      },
      removeSummary: async (summaryId) => {
        if (useCloud) await fb.deleteSummary(summaryId);
        else local.localDeleteSummary(summaryId);
        await refresh();
      },
      saveConfig: async (next) => {
        const payload = { ...next, teacherId: teacherId!, updatedAt: Date.now() };
        if (useCloud) await fb.saveConfig(payload);
        else local.localSaveConfig(payload);
        setConfig(payload);
      },
      loadSampleClassroom: async () => {
        if (useCloud) await fb.seedSampleClassroom(teacherId!);
        else local.localSeedSample();
        await refresh();
      },
      summariesForStudent: (studentId) =>
        summaries.filter((s) => s.studentId === studentId),
      lastSummaryForStudent: (studentId) =>
        summaries.find((s) => s.studentId === studentId),
    };
  }, [
    classes,
    students,
    summaries,
    config,
    loading,
    refresh,
    useCloud,
    teacherId,
  ]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
