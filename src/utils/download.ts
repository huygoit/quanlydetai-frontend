/**
 * Download utilities
 */

/**
 * Download a Blob as a file
 * @param blob - The blob to download
 * @param filename - The filename to save as
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Trì hoãn thu hồi URL để trình duyệt kịp ghi xong file lớn xuống đĩa
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

/**
 * Download from URL (opens in new tab or triggers download)
 * @param url - The URL to download from
 * @param filename - Optional filename (for Content-Disposition)
 */
export function downloadFromUrl(url: string, filename?: string): void {
  const link = document.createElement('a');
  link.href = url;
  if (filename) {
    link.download = filename;
  }
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
