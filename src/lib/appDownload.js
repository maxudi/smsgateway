export const PLAY_STORE_URL = 'https://play.google.com/apps/internaltest/4701569556762813660';
export const APK_URL = 'https://api.smsmax.netminas.com/storage/v1/object/public/app/app-release.apk';
export const TESTER_EMAIL = 'max@netminas.com';
export const TESTER_WHATSAPP_NUMBER = '5534988012700';
export const TESTER_WHATSAPP_DISPLAY = '+55 34 98801-2700';

export function getTesterWhatsappUrl(lang = 'pt', userEmail = '') {
  const emailHint = userEmail ? ` (${userEmail})` : '';
  const text =
    lang === 'en'
      ? `Hi! I'd like to be added to the Google Play internal tester list for SMSMax Gateway. My Google Play email is:${emailHint}`
      : `Olá! Gostaria de entrar na lista de testadores do SMSMax Gateway na Google Play. Meu e-mail da Google Play é:${emailHint}`;
  return `https://wa.me/${TESTER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function getTesterMailtoUrl(lang = 'pt', userEmail = '') {
  const emailHint = userEmail || (lang === 'en' ? '[your-gmail-here]' : '[seu-email-google-aqui]');
  const subject =
    lang === 'en'
      ? 'SMSMax Android - Google Play Internal Testing Access'
      : 'SMSMax Android - Liberação Teste Interno Google Play';
  const body =
    lang === 'en'
      ? `Hi,\n\nPlease add my Google account email to the SMSMax Gateway internal tester list on Google Play:\n\nGoogle Play Email: ${emailHint}\n\nThanks!`
      : `Olá,\n\nPor favor, adicione meu e-mail da Google Play na lista de testadores do aplicativo SMSMax Gateway:\n\nE-mail da Google Play: ${emailHint}\n\nObrigado!`;
  return `mailto:${TESTER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
