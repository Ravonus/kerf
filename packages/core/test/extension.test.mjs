import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserExtension, extensionSurface } from '../vite/extension.mjs'

test('packages local popup and options, retaining manifest permissions', () => {
  const manifest = { manifest_version: 3, version: '1.0.0', name: 'Test',
    action: { default_popup: 'popup.html' }, options_ui: { page: 'pages/options.html' } }
  const plugin = browserExtension(manifest)
  assert.deepEqual(plugin.config({root:'/project'}).build.rollupOptions.input, ['/project/popup.html', '/project/pages/options.html'])
  plugin.generateBundle.call({ emitFile(file) {
    assert.equal(file.fileName, 'manifest.json')
    assert.deepEqual(JSON.parse(file.source), manifest)
  } })
  for (const page of ['../popup.html', '/popup.html', 'https://example.com/popup.html', 'a//b.html']) {
    assert.throws(() => browserExtension({ ...manifest, action: { default_popup: page } }))
  }
})

test('existing extension embeds a named ES module with no dynamic child chunks', () => {
  const build = extensionSurface({entry: 'src/ui.tsx', fileName: 'settings.js'}).config().build
  assert.equal(build.lib.fileName(), 'settings.js')
  assert.deepEqual(build.lib.formats, ['es'])
  assert.equal(build.rollupOptions.output.inlineDynamicImports, true)
  assert.equal(build.emptyOutDir, false)
  assert.throws(() => extensionSurface({ entry: 'src/ui.tsx', fileName: '../outside.js' }))
})
