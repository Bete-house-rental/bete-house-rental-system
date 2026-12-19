import React, { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PasswordRecoveryPanel: React.FC = () => {
  const { updatePassword, dismissPasswordRecovery } = useApp();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setSaving(true);
    const result = await updatePassword(password);
    setSaving(false);
    if (!result.ok) {
      setError(result.error || 'Your password could not be updated.');
      return;
    }
    setSuccess(true);
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
          <LockKeyhole className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Choose a new password</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Set a new password for your Bete account. Use at least 8 characters.</p>
        {success ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            Your password has been updated. You can continue using Bete.
            <button type="button" onClick={dismissPasswordRecovery} className="mt-4 block w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700">Continue to Bete</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</p>}
            <label className="block text-xs font-semibold text-slate-700">
              New password
              <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal" />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Confirm new password
              <input type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal" />
            </label>
            <button type="submit" disabled={saving} className="w-full rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
