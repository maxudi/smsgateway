import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import ChangePasswordForm from '../components/ChangePasswordForm.jsx';

export default function ResetPassword() {
  const { isPasswordRecovery, clearPasswordRecovery } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  const [status, setStatus] = useState('checking'); // 'checking' | 'ready' | 'invalid'
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;
    let fallbackTimer = null;

    const searchParams = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
    const hashParams = new URLSearchParams(hashRaw);

    const hasErrorParam =
      searchParams.has('error') ||
      searchParams.has('error_code') ||
      hashParams.has('error') ||
      hashParams.has('error_code');

    if (hasErrorParam) {
      setStatus('invalid');
      return undefined;
    }

    const tokenHash = searchParams.get('token_hash');
    const otpType = searchParams.get('type') || hashParams.get('type');
    const hasPendingRecoveryToken =
      otpType === 'recovery' ||
      hashParams.has('access_token') ||
      searchParams.has('code') ||
      Boolean(tokenHash);

    if (isPasswordRecovery) {
      setStatus('ready');
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setStatus('ready');
      } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session) {
        setStatus('ready');
      }
    });

    (async () => {
      if (tokenHash && otpType === 'recovery') {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
        if (!active) return;
        if (error) {
          setStatus('invalid');
          return;
        }
        setStatus('ready');
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!active) return;

      if (data?.session) {
        setStatus('ready');
        return;
      }

      if (!hasPendingRecoveryToken && !isPasswordRecovery) {
        setStatus('invalid');
        return;
      }

      // Aguarda brevemente o Supabase processar o hash/code da URL
      fallbackTimer = setTimeout(async () => {
        if (!active) return;
        const { data: retryData } = await supabase.auth.getSession();
        if (!active) return;
        setStatus((prev) => (prev === 'ready' || retryData?.session ? 'ready' : 'invalid'));
      }, 2500);
    })();

    return () => {
      active = false;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      sub.subscription.unsubscribe();
    };
  }, [isPasswordRecovery]);

  useEffect(() => {
    if (!completed) return undefined;
    const timer = setTimeout(() => {
      navigate('/dashboard', { replace: true });
    }, 2000);
    return () => clearTimeout(timer);
  }, [completed, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      {/* Alternador de Idioma Flutuante */}
      <div className="absolute top-4 right-4 z-10 flex items-center bg-surface border border-white/10 rounded-xl p-0.5 shadow-lg">
        <button
          type="button"
          onClick={() => setLang('en')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
            lang === 'en'
              ? 'bg-accent/20 text-accent border border-accent/30 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Switch to English"
        >
          <span>🇺🇸</span>
          <span className="font-mono text-[11px]">EN</span>
        </button>
        <button
          type="button"
          onClick={() => setLang('pt')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
            lang === 'pt'
              ? 'bg-accent/20 text-accent border border-accent/30 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Mudar para Português (Brasil)"
        >
          <span>🇧🇷</span>
          <span className="font-mono text-[11px]">PT-BR</span>
        </button>
      </div>

      <div className="w-full max-w-sm">
        <div className="card w-full space-y-5 shadow-2xl border border-white/5">
          <div className="flex flex-col items-center justify-center gap-1.5">
            <img
              src="/logo-icon.png"
              alt="Max Netminas"
              className="h-14 w-auto object-contain drop-shadow-[0_4px_16px_rgba(34,211,238,0.2)]"
            />
            <div className="text-white text-2xl font-extrabold tracking-tight leading-none">
              Max <span className="text-accent font-semibold">Netminas</span>
            </div>
          </div>

          {status === 'checking' && (
            <div className="py-6 text-center space-y-3">
              <Loader2 size={28} className="mx-auto animate-spin text-accent" />
              <p className="text-sm text-slate-300">{t('auth.verifyingResetLink')}</p>
            </div>
          )}

          {status === 'invalid' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/15 text-danger border border-danger/30">
                <AlertTriangle size={24} />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-lg font-bold text-white">{t('auth.invalidResetLinkTitle')}</h1>
                <p className="text-xs text-slate-400 leading-relaxed">{t('auth.invalidResetLinkDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/login?recuperar=1')}
                className="btn-primary w-full"
              >
                {t('auth.requestNewLink')}
              </button>
              <Link to="/login" className="block text-xs text-slate-400 hover:text-accent transition">
                {t('auth.backToLogin')}
              </Link>
            </div>
          )}

          {status === 'ready' && !completed && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h1 className="text-lg font-bold text-white">{t('auth.resetPageTitle')}</h1>
                <p className="text-xs text-slate-400">{t('auth.resetPageSubtitle')}</p>
              </div>

              <ChangePasswordForm
                submitClassName="btn-primary w-full shadow-lg shadow-accent/10"
                labels={{
                  newPasswordLabel: t('auth.newPasswordLabel'),
                  newPasswordPlaceholder: t('auth.newPasswordPlaceholder'),
                  confirmPasswordLabel: t('auth.confirmPasswordLabel'),
                  confirmPasswordPlaceholder: t('auth.confirmPasswordPlaceholder'),
                  showPassword: t('auth.showPassword'),
                  hidePassword: t('auth.hidePassword'),
                  passwordMinError: t('auth.passwordMinError'),
                  passwordMismatchError: t('auth.passwordMismatchError'),
                  submitLabel: t('auth.saveNewPassword'),
                  processingLabel: t('auth.processing'),
                  successMessage: t('auth.passwordUpdatedSuccess'),
                }}
                onSuccess={() => {
                  clearPasswordRecovery();
                  setCompleted(true);
                }}
              />
            </div>
          )}

          {status === 'ready' && completed && (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success border border-success/30">
                <CheckCircle2 size={24} />
              </div>
              <p className="text-sm text-success font-medium">{t('auth.passwordUpdatedSuccess')}</p>
              <Link to="/dashboard" className="btn-primary w-full">
                {t('auth.goToDashboardNow')} <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
