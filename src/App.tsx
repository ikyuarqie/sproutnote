import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ToastProvider } from './components/ui/Toast';
import { LoginScreen } from './components/LoginScreen';
import { AppShell } from './components/layout/AppShell';
import { DraftSummary } from './pages/DraftSummary';
import { ClassMaster } from './pages/ClassMaster';
import { StudentRoster } from './pages/StudentRoster';
import { HistoryArchive } from './pages/HistoryArchive';
import { MessageConfig } from './pages/MessageConfig';
import type { AppView } from './types';

function Workspace() {
  const { teacherId, loading } = useAuth();
  const [view, setView] = useState<AppView>('draft');
  const [draftStudentId, setDraftStudentId] = useState('');
  const [historyStudentId, setHistoryStudentId] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-ink-500">
        Loading workspace…
      </div>
    );
  }

  if (!teacherId) {
    return <LoginScreen />;
  }

  return (
    <DataProvider>
      <AppShell view={view} onNavigate={setView}>
        {view === 'draft' ? (
          <DraftSummary initialStudentId={draftStudentId} />
        ) : null}
        {view === 'classes' ? (
          <ClassMaster
            onJumpToStudents={(className) => {
              setStudentClassFilter(className);
              setView('students');
            }}
          />
        ) : null}
        {view === 'students' ? (
          <StudentRoster
            initialClassFilter={studentClassFilter}
            onWriteSummary={(studentId) => {
              setDraftStudentId(studentId);
              setView('draft');
            }}
            onViewHistory={(studentId) => {
              setHistoryStudentId(studentId);
              setView('history');
            }}
          />
        ) : null}
        {view === 'history' ? (
          <HistoryArchive initialStudentId={historyStudentId} />
        ) : null}
        {view === 'config' ? <MessageConfig /> : null}
      </AppShell>
    </DataProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Workspace />
      </AuthProvider>
    </ToastProvider>
  );
}
