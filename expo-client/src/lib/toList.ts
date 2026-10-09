export function toList<T>(res: unknown): T[] | null {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === 'object') {
    const r = res as Record<string, unknown>;
    for (const key of ['items', 'questions', 'users', 'docs', 'results']) {
      if (Array.isArray(r[key])) return r[key] as T[];
    }
  }
  return null;
}
