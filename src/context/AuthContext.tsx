import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  isFirebaseConfigured,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
} from '../lib/firebase';
import {
  isLocalDemoSignedIn,
  localSignInDemo,
  localSignOutDemo,
  LOCAL_TEACHER_ID,
} from '../lib/localStore';

interface AuthContextValue {
  user: User | null;
  teacherId: string | null;
  loading: boolean;
  isDemo: boolean;
  firebaseReady: boolean;
  signIn: () => Promise<void>;
  signInDemo: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [demo, setDemo] = useState(isLocalDemoSignedIn());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    return subscribeToAuth((next) => {
      setUser(next);
      setLoading(false);
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      teacherId: user?.uid ?? (demo ? LOCAL_TEACHER_ID : null),
      loading,
      isDemo: demo && !user,
      firebaseReady: isFirebaseConfigured,
      signIn: async () => {
        await signInWithGoogle();
        localSignOutDemo();
        setDemo(false);
      },
      signInDemo: () => {
        localSignInDemo();
        setDemo(true);
      },
      signOut: async () => {
        if (user) await signOutUser();
        localSignOutDemo();
        setDemo(false);
      },
    }),
    [user, demo, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
