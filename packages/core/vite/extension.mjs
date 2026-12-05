import { resolve } from 'node:path'

// Build a Kerf UI entry for an existing browser extension. Each entry is a local,
// self-contained ES module, suitable for import by its popup or options page.
export function extensionSurface({ entry, fileName = 'surface.js' }) {
  if (!entry || !/^[a-z0-9][a-z0-9._-]*\.js$/i.test(fileName)) {
    throw new TypeError('Provide an entry and a local JavaScript file name')
  }
  return {
    name: 'kerf:extension-surface',
    apply: 'build',
    config() {
      return {
        base: './',
        build: {
          emptyOutDir: false,
          lib: { entry, formats: ['es'], fileName: () => fileName },
          rollupOptions: { output: { inlineDynamicImports: true } },
        },
      }
    },
  }
}

// Package normal Kerf HTML entries as MV3 popup and options pages. Vite keeps
// their scripts external; the application supplies its own manifest permissions.
export function browserExtension(manifest) {
  if (manifest?.manifest_version !== 3 || !manifest.name || !manifest.version) {
    throw new TypeError('Provide a Manifest V3 name and version')
  }
  const pages = [...new Set([manifest.action?.default_popup, manifest.options_ui?.page, manifest.options_page].filter(Boolean))]
  if (!pages.length || pages.some((p) => typeof p !== 'string' || !/^[\w./-]+\.html$/.test(p) || p.startsWith('/') || p.split('/').some((part) => !part || part === '..' || part === '.'))) {
    throw new TypeError('Provide relative popup or options HTML entries')
  }
  return {
    name: 'kerf:browser-extension',
    apply: 'build',
    config(config = {}) {
      const root = config.root ?? process.cwd()
      return { base: './', build: { rollupOptions: { input: pages.map((page) => resolve(root, page)) } } }
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.json', source: JSON.stringify(manifest, null, 2) })
    },
  }
}
