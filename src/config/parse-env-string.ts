export function parseEnvString(raw: string | undefined, fallback = ''): string {
  if (raw == null) return fallback;
  const s = String(raw).trim();
  if (s.length >= 2) {
    const outerSingle = s.startsWith("'") && s.endsWith("'");
    const outerDouble = s.startsWith('"') && s.endsWith('"');
    if (outerSingle || outerDouble) return s.slice(1, -1);
  }
  return s;
}
