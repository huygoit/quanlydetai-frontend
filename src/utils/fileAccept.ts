/** Đuôi file cho minh chứng / hồ sơ Module 5–6: PDF, Word, ZIP */
export const EXT_PDF_WORD_ZIP = [
  '.pdf',
  '.doc',
  '.docx',
  '.zip',
] as const;

export const ACCEPT_PDF_WORD_ZIP =
  '.pdf,.doc,.docx,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip,application/x-zip-compressed';

export function layDuoiFile(ten: string): string {
  const i = ten.lastIndexOf('.');
  if (i < 0) return '';
  return ten.slice(i).toLowerCase();
}

export function laFilePdfWordZip(file: {
  name?: string;
  type?: string;
}): boolean {
  const ext = layDuoiFile(String(file.name || ''));
  if ((EXT_PDF_WORD_ZIP as readonly string[]).includes(ext)) return true;
  const mime = String(file.type || '').toLowerCase();
  return (
    mime === 'application/pdf' ||
    mime === 'application/msword' ||
    mime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mime === 'application/zip' ||
    mime === 'application/x-zip-compressed'
  );
}

export const MSG_FILE_PDF_WORD_ZIP =
  'Chỉ chấp nhận file PDF, Word (.doc, .docx) hoặc ZIP.';
