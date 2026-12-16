import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // Pages already runs build:demo into dist-demo. Keep local demos explicit.
  const hosted = process.env.CF_PAGES === '1' && mode === 'demo'
  const publicSite = hosted || mode === 'public'
  return {
    plugins: [
      react(),
      tailwind(),
      {
        name: 'public-markets-entry',
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            return publicSite ? html.replace('/src/main.tsx', '/src/Public.tsx') : html
          },
        },
      },
    ],
  }
})
