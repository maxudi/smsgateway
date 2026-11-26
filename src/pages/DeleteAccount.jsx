import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Trash2, CheckCircle2, AlertTriangle, ArrowLeft, Clock, Database, Mail,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const COPY = {
  pt: {
    badge: 'Direitos do Titular · LGPD & Google Play',
    title: 'Solicitação de Exclusão de Dados e Conta',
    subtitle:
      'Em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018) e com as políticas da Google Play, você pode solicitar a exclusão permanente da sua conta ou dos seus dados armazenados na plataforma SMSMax.',
    whatDeletedTitle: 'Quais dados são excluídos',
    whatDeletedItems: [
      'Cadastro da conta (e-mail, nome/razão social, perfil e credenciais de acesso).',
      'Aparelhos Android vinculados, chaves de API (tokens) e configurações de Webhook.',
      'Contatos, grupos, campanhas, links curtos e todo o histórico de SMS (fila, enviados, falhas e recebidos).',
    ],
    retentionTitle: 'Prazo de atendimento e retenção',
    retentionDesc:
      'Solicitações enviadas por este formulário são processadas em até 15 dias corridos. Se preferir exclusão imediata, você pode fazê-la diretamente na sua área logada em Perfil / Planos.',
    loggedInTip: 'Você está conectado com',
    loggedInLink: 'Ir para Perfil para exclusão imediata',
    formTitle: 'Enviar solicitação formal',
    emailLabel: 'E-mail da conta cadastrada',
    emailPlaceholder: 'seu@email.com',
    typeLabel: 'Tipo de solicitação',
    typeFull: 'Excluir minha conta e todos os dados associados',
    typePartial: 'Manter a conta, mas excluir histórico de SMS e contatos',
    reasonLabel: 'Motivo ou observação (opcional)',
    reasonPlaceholder: 'Ex.: Não utilizo mais o serviço / Desejo remover meu histórico de mensagens.',
    submitBtn: 'Solicitar exclusão de dados',
    submittingBtn: 'Enviando solicitação...',
    successTitle: 'Solicitação registrada com sucesso',
    alreadyPendingNote: 'Já havia uma solicitação pendente para este e-mail. Mantivemos o mesmo protocolo em análise:',
    protocolLabel: 'Protocolo:',
    successDesc:
      'Nossa equipe processará a remoção conforme a LGPD. Guarde o número de protocolo acima para acompanhamento.',
    newRequestBtn: 'Enviar outra solicitação',
    viewPrivacy: 'Ver Política de Privacidade',
    backHome: 'Voltar ao início',
  },
  en: {
    badge: 'Data Subject Rights · LGPD & Google Play',
    title: 'Account & Data Deletion Request',
    subtitle:
      'In compliance with the Brazilian General Data Protection Law (LGPD) and Google Play policies, you may request permanent deletion of your account or stored data on the SMSMax platform.',
    whatDeletedTitle: 'What data is deleted',
    whatDeletedItems: [
      'Account record (email, full name / company, profile, and authentication credentials).',
      'Linked Android devices, API tokens, and Webhook configurations.',
      'Contacts, groups, campaigns, short links, and all SMS history (queued, sent, failed, and inbound).',
    ],
    retentionTitle: 'Processing time & retention',
    retentionDesc:
      'Requests submitted through this form are processed within 15 days. If you want immediate self-service deletion, you can delete your account directly from Profile while signed in.',
    loggedInTip: 'You are currently signed in as',
    loggedInLink: 'Go to Profile for immediate deletion',
    formTitle: 'Submit formal request',
    emailLabel: 'Registered account email',
    emailPlaceholder: 'you@email.com',
    typeLabel: 'Request type',
    typeFull: 'Delete my account and all associated data',
    typePartial: 'Keep my account, delete SMS history and contacts only',
    reasonLabel: 'Reason or notes (optional)',
    reasonPlaceholder: 'e.g. No longer using the service / Want to clear message history.',
    submitBtn: 'Submit deletion request',
    submittingBtn: 'Submitting request...',
    successTitle: 'Request registered successfully',
    alreadyPendingNote: 'A pending request already exists for this email. Your active reference ID is:',
    protocolLabel: 'Reference ID:',
    successDesc:
      'Our team will process your request under LGPD guidelines. Save the reference ID above for your records.',
    newRequestBtn: 'Submit another request',
    viewPrivacy: 'View Privacy Policy',
    backHome: 'Back to home',
  },
};

export default function DeleteAccount() {
  const { user, session } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const c = COPY[lang] || COPY.pt;

  const [email, setEmail] = useState(user?.email ?? '');
  const [requestType, setRequestType] = useState('FULL_ACCOUNT');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const { data, error: rpcErr } = await supabase.rpc('submit_data_deletion_request', {
        p_email: email.trim(),
        p_request_type: requestType,
        p_reason: reason.trim() || null,
      });

      if (rpcErr) {
        setError(rpcErr.message);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err?.message ?? 'Erro ao enviar solicitação.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-slate-200">
      <header className="border-b border-white/5 bg-surface/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-white font-bold text-lg hover:opacity-90 transition">
            <img src="/logo-icon.png" alt="Max Netminas" className="h-8 w-8 object-contain shrink-0" />
            <span>Max <span className="text-accent">Netminas</span></span>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center bg-surface border border-white/10 rounded-xl p-0.5 shadow-inner">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  lang === 'en'
                    ? 'bg-accent/20 text-accent border border-accent/30 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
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
              >
                <span>🇧🇷</span>
                <span className="font-mono text-[11px]">PT-BR</span>
              </button>
            </div>

            <Link to="/privacidade" className="text-slate-400 hover:text-white transition hidden sm:inline">
              {c.viewPrivacy}
            </Link>
            <Link to={session ? '/perfil' : '/login'} className="btn-ghost text-xs px-3 py-1.5">
              {session ? t('nav.profile') : t('auth.loginButton')}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-danger/10 border border-danger/25 text-danger text-xs font-semibold">
            <ShieldCheck size={14} />
            <span>{c.badge}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{c.title}</h1>
          <p className="text-sm text-slate-400 leading-relaxed">{c.subtitle}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-2.5 border border-white/10">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Database size={16} className="text-accent" />
              <span>{c.whatDeletedTitle}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
              {c.whatDeletedItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="card space-y-2.5 border border-white/10">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Clock size={16} className="text-accent" />
              <span>{c.retentionTitle}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{c.retentionDesc}</p>
            {session && user?.email && (
              <div className="pt-1 text-xs">
                <span className="text-slate-400">{c.loggedInTip} <strong className="text-white">{user.email}</strong>. </span>
                <Link to="/perfil" className="text-accent hover:underline font-medium">
                  {c.loggedInLink}
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="card border border-white/10 shadow-xl p-6 sm:p-8 space-y-5">
          {result ? (
            <div className="space-y-4 text-center py-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success border border-success/30">
                <CheckCircle2 size={24} />
              </div>
              <h2 className="text-xl font-bold text-white">{c.successTitle}</h2>
              {result.already_pending && (
                <p className="text-xs text-amber-300">{c.alreadyPendingNote}</p>
              )}
              <div className="inline-block rounded-lg bg-bg border border-white/10 px-4 py-2 text-xs font-mono text-accent">
                {c.protocolLabel} {result.protocol}
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">{c.successDesc}</p>
              <button
                type="button"
                onClick={() => { setResult(null); setReason(''); }}
                className="btn-ghost text-xs mx-auto"
              >
                {c.newRequestBtn}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-base font-bold text-white border-b border-white/10 pb-3">
                <Mail size={18} className="text-accent" />
                <h2>{c.formTitle}</h2>
              </div>

              <div>
                <label className="label">{c.emailLabel}</label>
                <input
                  type="email"
                  required
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={c.emailPlaceholder}
                />
              </div>

              <div>
                <label className="label">{c.typeLabel}</label>
                <select
                  className="input"
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value)}
                >
                  <option value="FULL_ACCOUNT">{c.typeFull}</option>
                  <option value="PARTIAL_DATA">{c.typePartial}</option>
                </select>
              </div>

              <div>
                <label className="label">{c.reasonLabel}</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  className="input resize-y"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={c.reasonPlaceholder}
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" disabled={busy} className="btn-danger w-full py-2.5">
                <Trash2 size={16} />
                {busy ? c.submittingBtn : c.submitBtn}
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-white/5">
          <Link to="/" className="flex items-center gap-1.5 text-accent hover:underline font-medium">
            <ArrowLeft size={14} /> {c.backHome}
          </Link>
          <Link to="/privacidade" className="hover:text-white transition">
            {c.viewPrivacy}
          </Link>
        </div>
      </main>
    </div>
  );
}
