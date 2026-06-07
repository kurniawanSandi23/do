/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string; // Menghapus tanda tanya (?) agar wajib bertipe string
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}