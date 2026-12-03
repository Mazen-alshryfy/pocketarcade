export const APP_VERSION: string = __APP_VERSION__;

/** Repository URL, injected at build time by CI (VITE_REPO_URL). */
export const REPO_URL: string = (import.meta.env.VITE_REPO_URL ?? '').replace(/\/$/, '');

export const links = REPO_URL
  ? {
      source: REPO_URL,
      docs: `${REPO_URL}/tree/main/docs`,
      releases: `${REPO_URL}/releases`,
      issues: `${REPO_URL}/issues`,
    }
  : null;
