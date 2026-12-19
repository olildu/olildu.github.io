// The site is static, so a "sent" letter is handed to the visitor's own mail app.

export const TO = 'ebinsanthosh06@gmail.com';

export const ROLES = ['Recruiter', 'Hiring manager', 'Engineer', 'Something else'];

export const emptyLetter = () => ({ message: '', role: '', name: '', email: '', company: '', website: '' });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Friendly inline errors, keyed by field. Empty object means good to go. */
export function validate(f) {
  const e = {};
  if (!f.message.trim()) e.message = 'Say a little something first.';
  if (!f.name.trim()) e.name = 'What should I call you?';
  if (!f.email.trim()) e.email = "I'll need an email to write back.";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "That email doesn't look quite right.";
  return e;
}

export const isSpam = (f) => Boolean(f.website && f.website.trim());

export function subject(f) {
  return `Hello from ${f.name.trim()}`;
}

/** The letter as plain text: used for the mail body and the clipboard. */
export function letterText(f) {
  const lines = ['Dear Ebin,', '', f.message.trim(), '', 'Best,', f.name.trim(), '', '---'];
  lines.push(`Name: ${f.name.trim()}`);
  lines.push(`Email: ${f.email.trim()}`);
  if (f.role) lines.push(`Role: ${f.role}`);
  if (f.company.trim()) lines.push(`Company: ${f.company.trim()}`);
  return lines.join('\r\n');
}

export function mailtoUrl(f) {
  return `mailto:${TO}?subject=${encodeURIComponent(subject(f))}&body=${encodeURIComponent(letterText(f))}`;
}

/** Hand the letter to the mail app. An anchor click keeps the page where it is. */
export function openMail(url) {
  const a = document.createElement('a');
  a.href = url;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function today() {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
