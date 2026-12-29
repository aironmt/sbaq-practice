// After each build, lists every file in the finished app so the service worker can save them all.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

export function offlinePlugin(): Plugin {
  let outDir = ''
  let source = ''

  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      source = join(config.root, 'src', 'service-worker.js')
    },
    closeBundle() {
      const template = readFileSync(source, 'utf8')
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => join(entry.parentPath, entry.name).slice(outDir.length + 1))
        .map((file) => file.replaceAll('\\', '/'))
        .sort()

      // Any change to any file gives a new version, which tells phones to update.
      const hash = createHash('sha256').update(template)
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)))

      const worker = template
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(files))
      writeFileSync(join(outDir, 'sw.js'), worker)
    },
  }
}
