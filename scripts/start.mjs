#!/usr/bin/env node
// One command to see the demo: installs what is missing, then opens the deck.
// The deck is at /deck and the prototype is in the same app (link in the deck, or /pulls).
import { existsSync } from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const isWin = process.platform === 'win32'
const npm = isWin ? 'npm.cmd' : 'npm'

const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 20 || (major === 20 && minor < 19)) {
  console.error(`Node ${process.versions.node} is too old. Install Node 20.19 or newer: https://nodejs.org`)
  process.exit(1)
}

const run = (args) => spawnSync(npm, args, { cwd: root, stdio: 'inherit', shell: isWin })

if (!existsSync(join(root, 'node_modules', 'vite'))) {
  console.log('\nFirst run: installing dependencies (about a minute)...\n')
  if (run(['install', '--no-audit', '--no-fund']).status !== 0) {
    console.error('\nnpm install failed. Check your network and try again.')
    process.exit(1)
  }
}

console.log('\nStarting. The presentation opens in your browser.')
console.log('  Presentation: http://localhost:5173/deck')
console.log('  Prototype:    http://localhost:5173/pulls   (or use "Open the demo" on the last slide)\n')

const child = spawn(npm, ['run', 'dev', '--', '--open', '/deck', '--port', '5173'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWin,
})
child.on('exit', (code) => process.exit(code ?? 0))
process.on('SIGINT', () => child.kill('SIGINT'))
