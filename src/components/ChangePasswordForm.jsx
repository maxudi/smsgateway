import { useState } from 'react';
import { Eye, EyeOff, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';

const DEFAULT_LABELS = {
  newPasswordLabel: 'Nova senha',
  newPasswordPlaceholder: 'Mínimo 6 caracteres',
  confirmPasswordLabel: 'Confirmar nova senha',
  confirmPasswordPlaceholder: 'Repita a nova senha',
  showPassword: 'Mostrar senha',
  hidePassword: 'Ocultar senha',
  passwordMinError: 'A nova senha deve ter no mínimo 6 caracteres.',
  passwordMismatchError: 'As senhas digitadas não coincidem.',
  submitLabel: 'Salvar nova senha',
  processingLabel: 'Salvando...',
  successMessage: 'Senha alterada com sucesso!',
};

/** Formulário reutilizável de atualização de senha via supabase.auth.updateUser. */
export default function ChangePasswordForm({ labels = {}, onSuccess, submitClassName = 'btn-primary' }) {
  const txt = { ...DEFAULT_LABELS, ...labels };
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError(txt.passwordMinError);
      return;
    }
    if (password !== confirmPassword) {
      setError(txt.passwordMismatchError);
      return;
    }

    setBusy(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setSuccess(txt.successMessage);
      onSuccess?.();
    } catch (err) {
      setError(err?.message ?? 'Erro ao atualizar a senha.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">{txt.newPasswordLabel}</label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            minLength={6}
            required
            autoComplete="new-password"
            className="input pr-10"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={txt.newPasswordPlaceholder}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
            aria-label={showPassword ? txt.hidePassword : txt.showPassword}
            title={showPassword ? txt.hidePassword : txt.showPassword}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <div>
        <label className="label">{txt.confirmPasswordLabel}</label>
        <div className="relative">
          <input
            type={showConfirm ? 'text' : 'password'}
            minLength={6}
            required
            autoComplete="new-password"
            className="input pr-10"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={txt.confirmPasswordPlaceholder}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
            aria-label={showConfirm ? txt.hidePassword : txt.showPassword}
            title={showConfirm ? txt.hidePassword : txt.showPassword}
          >
            {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <button type="submit" disabled={busy} className={submitClassName}>
        <Lock size={15} />
        {busy ? txt.processingLabel : txt.submitLabel}
      </button>
    </form>
  );
}
