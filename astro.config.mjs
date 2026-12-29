import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { localize } from './src/reference.ts'
import { defineConfig } from 'astro/config'
import {prepare} from './scripts/placeholders.mjs'

export default defineConfig({
  output: 'static',
  server: { host: '127.0.0.1', port: 4321 },
  integrations: [{
    name: 'local-reference-assets',
    hooks: {
      'astro:build:done': async ({dir}) => {
        cpSync('snapshot', dir, {
          recursive: true,
          filter: file => !/\.(html|xml)$/.test(file),
        })
        await prepare(dir)
        for (const name of readdirSync('snapshot/playground')) {
          if (!name.endsWith('.html') || name === 'index.html') continue
          const file = 'playground/' + name
          writeFileSync(new URL(file,dir), localize(readFileSync('snapshot/'+file,'utf8')))
        }
        const fonts = readFileSync('snapshot/vendor/fonts.googleapis.com/css2','utf8')
        writeFileSync(new URL('vendor/typography.css',dir),fonts.replaceAll('https://fonts.gstatic.com/','/vendor/fonts.gstatic.com/'))
      },
    },
  }],
})
