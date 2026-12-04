/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_UPLOAD_URL: string;
  /** Opcional: sem ela o mapa e a geocodificação ficam desligados. */
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_GOOGLE_MAPS_MAP_ID?: string;
  /** Instalação do build (src/config/instalacoes.ts): 'brv' (padrão) ou o id de um cliente, ex. 'split'. */
  readonly VITE_INSTALACAO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
