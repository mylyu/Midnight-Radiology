import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compactMediaIndex } from '../vite.config.ts'

const index = compactMediaIndex()
const absolute = p => fileURLToPath(new URL('../src/' + p, import.meta.url))
const filename = 'media-manifest.generated.json'
const original = JSON.parse(readFileSync(absolute('lib/' + filename), 'utf8'))
const id = index.resolveId('./' + filename, absolute('lib/chapter-assets.ts'))
assert.ok(id)
assert.equal(id, index.resolveId('../lib/' + filename, absolute('game/chapter-save-assets.ts')))
assert.equal(index.resolveId('./image-assets.catalog.json', absolute('lib/chapter-assets.ts')), undefined)
const source = index.load.call({ addWatchFile(file) {
  assert.equal(file, absolute('lib/' + filename))
} }, id)
const compiled = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
assert.deepEqual(compiled.default, original, 'Preserve hashes, sizes, paths, order and historic card references')
console.log('PASS production media index round trip for all chapters')
