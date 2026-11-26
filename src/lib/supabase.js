import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL || 'https://api.smsmax.netminas.com';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!anonKey) {
  console.warn('VITE_SUPABASE_ANON_KEY não configurada.');
}

// Cliente único compartilhado por toda a aplicação
export const supabase = createClient(url, anonKey ?? '');

/** Envia o e-mail de recuperação de senha apontando para a rota pública de redefinição. */
export function sendPasswordResetEmail(email) {
  return supabase.auth.resetPasswordForEmail(String(email ?? '').trim(), {
    redirectTo: `${window.location.origin}/redefinir-senha`,
  });
}

/** Envia um link mágico de acesso único (Magic Link) apontando para o dashboard. */
export function sendMagicLinkEmail(email) {
  return supabase.auth.signInWithOtp({
    email: String(email ?? '').trim(),
    options: {
      emailRedirectTo: `${window.location.origin}/dashboard`,
    },
  });
}

/** Formata erros comuns do envio de Magic Link para mensagens amigáveis. */
export function formatMagicLinkError(err, lang = 'pt') {
  const raw = String(err?.message ?? '').toLowerCase();
  const isPt = lang === 'pt';

  if (err?.status === 429 || raw.includes('rate limit') || raw.includes('security purposes')) {
    return isPt
      ? 'Limite de envios atingido. Aguarde alguns instantes antes de solicitar um novo link.'
      : 'Email rate limit reached. Please wait a moment before requesting another link.';
  }
  if (raw.includes('invalid') && raw.includes('email')) {
    return isPt
      ? 'Informe um endereço de e-mail válido.'
      : 'Please enter a valid email address.';
  }
  return err?.message || (isPt ? 'Não foi possível enviar o link de acesso.' : 'Could not send the sign-in link.');
}
