import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const { signIn, signInDemo, firebaseReady } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onGoogle = async () => {
    setBusy(true);
    setError('');
    try {
      await signIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="card overflow-hidden">
          <div className="bg-gradient-to-br from-sprout-700 via-sprout-600 to-sprout-500 px-8 py-10 text-white">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Sprout size={26} />
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">SproutNote</h1>
            <p className="mt-2 text-sm text-sprout-50/90">
              Weekly student development summaries — warm, polished, and ready for parents.
            </p>
          </div>

          <div className="space-y-4 p-8">
            {firebaseReady ? (
              <button
                type="button"
                className="btn-primary w-full py-2.5"
                disabled={busy}
                onClick={() => void onGoogle()}
              >
                {busy ? 'Signing in…' : 'Continue with Google'}
              </button>
            ) : (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Firebase env vars are not set. You can still explore with local demo storage, or add
                credentials from <code>.env.example</code>.
              </div>
            )}

            <button
              type="button"
              className="btn-secondary w-full py-2.5"
              onClick={signInDemo}
            >
              Continue in local demo mode
            </button>

            {error ? (
              <p className="text-sm text-red-600">{error}</p>
            ) : null}

            <p className="text-center text-xs text-ink-400">
              Per-teacher private data. Ownership-protected Firestore rules when cloud-connected.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
