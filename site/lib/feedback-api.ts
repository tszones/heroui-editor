export type FeedbackError =
  | 'invalid'
  | 'invalidEmail'
  | 'rateLimited'
  | 'unavailable';
export type FeedbackResult = { received: true } | { error: FeedbackError };

/** Browser calls only this site's Worker; ERP credentials stay on the server. */
export async function submitFeedback(
  body: string,
  locale: string,
  email: string
): Promise<FeedbackResult> {
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body, locale, email }),
    });
    if (response.ok) {
      const result = (await response.json()) as { received?: boolean };
      return result.received === true
        ? { received: true }
        : { error: 'unavailable' };
    }
    const result = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    if (result?.error === 'invalidEmail') return { error: 'invalidEmail' };
    return {
      error:
        response.status === 429
          ? 'rateLimited'
          : response.status === 400 || response.status === 413
            ? 'invalid'
            : 'unavailable',
    };
  } catch {
    return { error: 'unavailable' };
  }
}
