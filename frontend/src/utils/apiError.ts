/** Extract the first human-readable error message from a DRF error response. */
export function extractApiError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const data = (err as { response?: { data?: unknown } }).response?.data;
    if (!data) return fallback;
    if (typeof data === 'string') return data;
    if (typeof data === 'object') {
      const d = data as Record<string, unknown>;
      if (typeof d.detail === 'string') return d.detail;
      const msgs = Object.values(d)
        .flatMap((v) => (Array.isArray(v) ? v : [v]))
        .map(String)
        .filter(Boolean);
      if (msgs.length > 0) return msgs[0];
    }
  }
  return fallback;
}
