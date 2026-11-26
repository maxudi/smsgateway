import { useEffect } from 'react';
import { X, Mail, MessageCircle, ExternalLink, Download, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  PLAY_STORE_URL,
  APK_URL,
  TESTER_EMAIL,
  TESTER_WHATSAPP_DISPLAY,
  getTesterMailtoUrl,
  getTesterWhatsappUrl,
} from '../lib/appDownload.js';

const COPY = {
  pt: {
    badge: 'Google Play · Teste Interno',
    title: 'Baixar SMSMax Android na Google Play',
    subtitle: 'O aplicativo está disponível diretamente na Google Play em fase de Teste Interno.',
    noticeTitle: 'Importante: liberação prévia para testadores',
    noticeText:
      'Para conseguir abrir e baixar o app na loja, você precisa primeiro enviar o e-mail da sua conta Google (Play Store) para ser adicionado à lista de teste. Caso contrário, a Google Play exibirá "App não disponível".',
    step1: '1. Envie seu e-mail da Google Play para liberação:',
    whatsappBtn: `WhatsApp (${TESTER_WHATSAPP_DISPLAY})`,
    emailBtn: `E-mail (${TESTER_EMAIL})`,
    step2: '2. Após receber a confirmação, acesse a loja:',
    playBtn: 'Já estou na lista · Abrir Google Play',
    apkPrefix: 'Prefere instalar manualmente fora da loja?',
    apkLink: 'Baixar .apk direto',
  },
  en: {
    badge: 'Google Play · Internal Testing',
    title: 'Get SMSMax Android on Google Play',
    subtitle: 'The app is available directly on Google Play in Internal Testing.',
    noticeTitle: 'Important: prior tester whitelist required',
    noticeText:
      'To open and download the app from the store, please send your Google (Play Store) account email first so we can add you to the tester list. Otherwise Google Play will show "App not available".',
    step1: '1. Send your Google Play email to request access:',
    whatsappBtn: `WhatsApp (${TESTER_WHATSAPP_DISPLAY})`,
    emailBtn: `Email (${TESTER_EMAIL})`,
    step2: '2. Once added, open the store link:',
    playBtn: 'Already whitelisted · Open Google Play',
    apkPrefix: 'Prefer manual sideload installation?',
    apkLink: 'Download .apk directly',
  },
};

export default function AppDownloadModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const c = COPY[lang] || COPY.pt;

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const userEmail = user?.email ?? '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md border border-white/10 shadow-2xl space-y-4 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-bg border border-white/10 shadow-md">
              <img src="/play.png" alt="Google Play" className="h-6 w-6 object-contain" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300 mb-1">
                {c.badge}
              </span>
              <h2 className="text-base font-bold text-white leading-tight">{c.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close' : 'Fechar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{c.subtitle}</p>

        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-amber-200">
            <Info size={15} className="text-amber-400 shrink-0" />
            <span>{c.noticeTitle}</span>
          </div>
          <p className="text-slate-200/90 leading-relaxed">{c.noticeText}</p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-200">{c.step1}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href={getTesterWhatsappUrl(lang, userEmail)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs py-2.5"
            >
              <MessageCircle size={15} />
              <span>{c.whatsappBtn}</span>
            </a>
            <a
              href={getTesterMailtoUrl(lang, userEmail)}
              className="btn-ghost border border-white/10 text-slate-200 text-xs py-2.5"
            >
              <Mail size={15} className="text-accent" />
              <span>{c.emailBtn}</span>
            </a>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div className="text-xs font-semibold text-slate-200">{c.step2}</div>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full py-2.5 text-xs sm:text-sm shadow-lg shadow-accent/15"
          >
            <ExternalLink size={15} />
            <span>{c.playBtn}</span>
          </a>
        </div>

        <div className="border-t border-white/10 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>{c.apkPrefix}</span>
          <a
            href={APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            download="smsmax-gateway.apk"
            className="inline-flex items-center gap-1 text-slate-300 hover:text-emerald-400 underline transition"
          >
            <Download size={12} /> {c.apkLink}
          </a>
        </div>
      </div>
    </div>
  );
}
