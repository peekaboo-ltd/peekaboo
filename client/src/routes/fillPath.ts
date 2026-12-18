/** Fills `:param` placeholders in `to` from route params. */
export const fillPath = (to: string, params: Record<string, string | undefined>) =>
  to.replace(/:([A-Za-z0-9_]+)/g, (_, key: string) => encodeURIComponent(params[key] ?? ''));
