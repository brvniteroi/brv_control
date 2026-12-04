import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { instalacaoPorId, type Instalacao } from './src/config/instalacoes';

/** Manifesto do app instalável (PWA) da instalação. O da BRV é o public/manifest.webmanifest. */
function manifesto(inst: Instalacao): string {
  const e = inst.empresa;
  return JSON.stringify(
    {
      name: e.sistema,
      short_name: e.sistema,
      description: e.descricaoApp,
      lang: 'pt-BR',
      start_url: '/campo',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#F1F5F9',
      theme_color: e.corTema,
      icons: [
        { src: e.icone192, sizes: '192x192', type: e.icone192.endsWith('.svg') ? 'image/svg+xml' : 'image/png', purpose: 'any' },
        { src: e.icone512, sizes: '512x512', type: e.icone512.endsWith('.svg') ? 'image/svg+xml' : 'image/png', purpose: 'any' },
      ],
    },
    null,
    2,
  );
}

/**
 * Marca da instalação (VITE_INSTALACAO) no que não passa pelo React: título da aba, ícone, cor e manifesto.
 * Na BRV o index.html e o manifesto ficam como estão.
 */
function marcaDaInstalacao(inst: Instalacao): Plugin {
  const e = inst.empresa;
  let pastaSaida = 'dist';
  return {
    name: 'marca-da-instalacao',
    configResolved(config) {
      pastaSaida = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      if (inst.id === 'brv') return html;
      return html
        .replace(/<title>[^<]*<\/title>/, `<title>${e.sistema}</title>`)
        .replace(/(<link rel="icon" )type="[^"]*" href="[^"]*"/, `$1href="${e.favicon}"`)
        .replace(/(<meta name="theme-color" content=")[^"]*"/, `$1${e.corTema}"`)
        .replace(/(<link rel="apple-touch-icon" href=")[^"]*"/, `$1${e.icone192}"`)
        .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*"/, `$1${e.sistema}"`);
    },
    configureServer(server) {
      if (inst.id === 'brv') return;
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(manifesto(inst));
      });
    },
    // Depois que a pasta public foi copiada: troca o manifesto da BRV pelo da instalação
    closeBundle() {
      if (inst.id === 'brv') return;
      writeFileSync(resolve(pastaSaida, 'manifest.webmanifest'), manifesto(inst));
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // Id desconhecido para o build aqui (nunca publicar a BRV no lugar do cliente por engano)
  const instalacao = instalacaoPorId(process.env.VITE_INSTALACAO ?? env.VITE_INSTALACAO);

  return {
    plugins: [tailwindcss(), react(), marcaDaInstalacao(instalacao)],
    // O app só começa pelo index.html da raiz: sem isto o Vite varre o projeto inteiro procurando
    // .html (inclusive o backup do Field, ~68 mil arquivos, e o build do Android) e trava no "scanning dependencies"
    optimizeDeps: { entries: ['index.html'] },
    server: {
      // Pastas grandes que não são código do app: fora do vigia de arquivos
      watch: {
        ignored: ['**/scripts/**/dados/**', '**/amostra/**', '**/android/**', '**/android-web/**', '**/android-assinatura/**'],
      },
      // Acessível pelo celular na mesma rede (testar o PWA dos técnicos)
      host: true,
    },
  };
});
