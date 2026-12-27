// Hands a finished file to the person.
// Inside the private preview on claude.ai a page cannot start a download itself, so it asks the viewer.
const frame = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;

/** @returns true when saved, false when the person said no, null when it cannot be done here */
export async function saveFile(filename, bytes, type) {
  if (window.claude?.use) {
    const downloads = await frame;
    if (!downloads) return null;
    try { await downloads.save({ filename, data: new Blob([bytes], { type }) }); return true; } catch { return false; }
  }
  const url = URL.createObjectURL(new Blob([bytes], { type })), a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
