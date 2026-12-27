import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'

if (process.argv.length !== 2) throw Error('Offline packaging only. No options accepted.')
const { files } = await import('../experiments/e5/assets.mjs')
const root = 'dist/sensefind'
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex')
for (const [file] of files) {
  const dest = join(root, file)
  const src = join('experiments/e5', file)
  mkdirSync(dirname(dest), {recursive:true})
  if (!existsSync(dest)) copyFileSync(src, dest)
  if (hash(dest) !== hash(src)) throw Error('Package mismatch: ' + file)
}
const manifest = JSON.parse(readFileSync('extension/manifest.json'))
manifest.name += ' · 02A-1 runtime lab'
manifest.content_security_policy.extension_pages =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
for (const dest of [root,'dist/exact-control']) {
  mkdirSync(dest,{recursive:true})
  for (const file of ['background.js','panel.js','source.js','page.js','panel.css','highlight.css']) {
    copyFileSync(join('extension',file), join(dest,file))
  }
  for (const file of ['lab.js','lab-worker.js']) copyFileSync(join('experiments/mvp02a',file),join(dest,file))
  writeFileSync(join(dest,'manifest.json'), JSON.stringify(manifest,null,2))
  const html = readFileSync('extension/panel.html','utf8')
  writeFileSync(join(dest,'panel.html'),html.replace('</head>','<script defer src="lab.js"></script></head>'))
}
console.log('Packaged and verified bytes:',files.reduce((sum,f)=>sum+f[1],0))
