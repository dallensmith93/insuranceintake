/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_INTERNAL_PIN?: string;
  /** Optional absolute API origin (no trailing slash), e.g. http://127.0.0.1:3001 — use when not using Vite’s /api proxy. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
