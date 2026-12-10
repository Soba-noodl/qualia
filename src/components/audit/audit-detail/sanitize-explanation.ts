/** Returns the explanation only if it ends with a proper sentence terminator — drops truncated responses. */
export function sanitizeExplanation(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return /[.!?]$/.test(trimmed) ? trimmed : null;
}
