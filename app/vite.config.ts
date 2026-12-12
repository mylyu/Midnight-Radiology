import path from "path"
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

/** Rollup's complete module provenance, not a filename ownership guess. */
export function chunkSourcesPlugin(root = projectRoot): Plugin {
  return {
    name: 'delivery-chunk-sources', apply: 'build', enforce: 'post',
    generateBundle(_options, bundle) {
      const chunks = Object.fromEntries(Object.values(bundle).filter(chunk => chunk.type === 'chunk').map(chunk => {
        const modules = Object.keys(chunk.modules).map(id => path.isAbsolute(id)
          ? path.relative(root, id).split(path.sep).join('/') : `unresolved:${id}`).sort()
        return [chunk.fileName, { type: 'chunk', isEntry: chunk.isEntry, isDynamicEntry: chunk.isDynamicEntry,
          bytes: Buffer.byteLength(chunk.code, 'utf8'), sha256: createHash('sha256').update(chunk.code).digest('hex'), modules }]
      }))
      this.emitFile({ type: 'asset', fileName: 'chunk-sources.generated.json',
        source: JSON.stringify({ version: 1, kind: 'rollup-output-chunks', chunks }) + '\n' })
    },
  }
}

// The readable manifest stays the source of truth for audits, saves and dev.
// Ship each hashed path only once, including assets shared by several chapters.
export function compactMediaIndex(root = projectRoot): Plugin {
  const file = path.resolve(root, 'src/lib/media-manifest.generated.json')
  const virtual = '\0chapter-media-index'
  return {
    name: 'compact-chapter-media-index', apply: 'build', enforce: 'pre',
    resolveId(source, importer) {
      if (importer && source.endsWith('/media-manifest.generated.json') &&
          path.resolve(path.dirname(importer), source) === file) return virtual
    },
    load(id) {
      if (id !== virtual) return
      this.addWatchFile(file)
      const { chapters, ...metadata } = JSON.parse(readFileSync(file, 'utf8'))
      const keys = new Map(Object.keys(metadata.assets).map((key, i) => [key, i]))
      const groups = Object.entries<string[]>(chapters).map(([chapter, paths]) => [
        chapter, paths.map(asset => {
          const index = keys.get(asset)
          if (index === undefined) throw new Error(`Unknown media in ${chapter}: ${asset}`)
          return index
        }),
      ])
      return `const data = ${JSON.stringify(metadata)}
        const paths = Object.keys(data.assets)
        data.chapters = Object.fromEntries(${JSON.stringify(groups)}.map(
          ([chapter, indices]) => [chapter, indices.map(index => paths[index])]))
        export default data`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [inspectAttr(), react(), compactMediaIndex(), chunkSourcesPlugin()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(projectRoot, "./src"),
    },
  },
});
