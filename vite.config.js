import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Writes /sw.js with the list of built files, so the installed app opens offline after one visit. */
function serviceWorker() {
  return {
    name: 'shelfspace-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((file) => file.startsWith('assets/'))
      const files = ['./', ...built, ...readdirSync('public')]
      const source = readFileSync('src/sw.js', 'utf8')
      const version = createHash('sha256')
        .update(source + files.join() + readFileSync('index.html', 'utf8'))
        .digest('hex')
        .slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)),
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    serviceWorker(),
  ],
})
