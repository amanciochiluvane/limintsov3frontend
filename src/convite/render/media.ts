// Ficheiros dos convites antigos (WordPress) que o browser só carrega com CORS
// (animações Lottie e fontes) passam pela rota /api/convites/media do backend.
const CORS_PROXY_PREFIX = 'https://in.limintso.com/wp-content/uploads/';

export function corsSafeUrl(src: string): string {
  if (!src.startsWith(CORS_PROXY_PREFIX)) return src;
  const api = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_APP_BACKEND_URL : undefined;
  return api ? `${api}/api/convites/media?src=${encodeURIComponent(src)}` : src;
}
