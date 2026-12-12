/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WEB_SUGGEST_PROXY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
