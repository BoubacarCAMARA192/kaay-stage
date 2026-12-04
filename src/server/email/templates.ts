export function verifyEmailTemplate(opts: { url: string; appName?: string }) {
  const appName = opts.appName ?? "Kaay Stage";
  return {
    subject: `${appName} — Vérifiez votre e-mail / Verify your email`,
    html: `<p>Bonjour,</p><p>Cliquez pour vérifier votre e-mail :</p><p><a href="${opts.url}">Vérifier</a></p><p>English: Verify your email:</p><p><a href="${opts.url}">Verify</a></p><p>Ce lien expire dans 24 heures. / This link expires in 24 hours.</p>`,
    text: `Vérifiez votre e-mail: ${opts.url}\nVerify your email: ${opts.url}`,
  };
}

export function passwordResetTemplate(opts: { url: string; appName?: string }) {
  const appName = opts.appName ?? "Kaay Stage";
  return {
    subject: `${appName} — Réinitialisation du mot de passe / Reset password`,
    html: `<p>Bonjour,</p><p>Réinitialisez votre mot de passe :</p><p><a href="${opts.url}">Réinitialiser</a></p><p>English: Reset your password:</p><p><a href="${opts.url}">Reset</a></p><p>Ce lien expire dans 1 heure. / This link expires in 1 hour.</p>`,
    text: `Réinitialiser: ${opts.url}\nReset: ${opts.url}`,
  };
}

export function applicationSentTemplate(opts: { offerTitle: string; companyName: string }) {
  return {
    subject: `Kaay Stage — Candidature envoyée / Application sent`,
    html: `<p>Votre candidature a été transmise pour <strong>${escapeHtml(opts.offerTitle)}</strong> chez <strong>${escapeHtml(opts.companyName)}</strong>.</p><p>English: Your application was sent.</p>`,
    text: `Candidature envoyée pour ${opts.offerTitle} chez ${opts.companyName}.`,
  };
}

export function newApplicationTemplate(opts: { offerTitle: string; candidateName: string }) {
  return {
    subject: `Kaay Stage — Nouvelle candidature / New application`,
    html: `<p>Nouvelle candidature pour <strong>${escapeHtml(opts.offerTitle)}</strong> : ${escapeHtml(opts.candidateName)}.</p>`,
    text: `Nouvelle candidature pour ${opts.offerTitle} : ${opts.candidateName}.`,
  };
}

export function statusChangedTemplate(opts: { offerTitle: string; status: string }) {
  return {
    subject: `Kaay Stage — Statut de candidature / Application status`,
    html: `<p>Le statut de votre candidature pour <strong>${escapeHtml(opts.offerTitle)}</strong> est désormais : <strong>${escapeHtml(opts.status)}</strong>.</p>`,
    text: `Statut de candidature pour ${opts.offerTitle}: ${opts.status}.`,
  };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
