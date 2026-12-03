/**
 * Chỉ chấp nhận URL Google Drive (https) — tránh chèn link độc hại.
 * Cho phép để trống (khi đã có file minh chứng).
 */
export function laUrlGoogleDrive(raw: string | null | undefined): boolean {
  const s = String(raw || '').trim();
  if (!s) return true;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return (
      host === 'drive.google.com' ||
      host === 'www.drive.google.com'
    );
  } catch {
    return false;
  }
}

export const MSG_URL_GOOGLE_DRIVE =
  'URL minh chứng chỉ được dùng link Google Drive (https://drive.google.com/...).';
