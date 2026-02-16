import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { imagetools } from "vite-imagetools";

/**
 * Injects a <link rel="preload"> for the hero-banner image into index.html
 * so the LCP image is discoverable from the initial document.
 */
function heroImagePreloadPlugin(): Plugin {
  return {
    name: 'hero-image-preload',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;

        const heroAssets = Object.entries(ctx.bundle)
          .filter(([key]) => key.includes('hero-banner') && key.endsWith('.webp'))
          .map(([key, chunk]) => ({
            path: '/' + key,
            size: 'source' in chunk ? (chunk.source as Buffer).length : 0,
          }))
          .sort((a, b) => a.size - b.size);

        if (heroAssets.length >= 3) {
          const srcset = `${heroAssets[0].path} 400w, ${heroAssets[1].path} 800w, ${heroAssets[2].path} 1200w`;
          const sizes = '(max-width: 640px) 400px, (max-width: 1024px) 800px, 1200px';
          const tag = `<link rel="preload" as="image" imagesrcset="${srcset}" imagesizes="${sizes}" type="image/webp" fetchpriority="high">`;
          return html.replace('</head>', `  ${tag}\n  </head>`);
        }
        return html;
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    imagetools({
      defaultDirectives: (url) => {
        if (url.searchParams.has('skipwebp')) {
          return new URLSearchParams();
        }
        return new URLSearchParams({
          format: 'webp',
          quality: '85'
        });
      }
    }),
    heroImagePreloadPlugin(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
      },
    },
  },
}));
