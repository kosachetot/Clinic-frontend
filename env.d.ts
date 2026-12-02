/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Base URL of the Clinic Laravel API, e.g. http://192.168.1.60/clinic/api
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
