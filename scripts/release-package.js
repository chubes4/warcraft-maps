// Homeboy release step: build and check every map, copy each to a file name with the version in it,
// and print those files as JSON on the last line. Homeboy attaches them to the GitHub release.
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const { version } = require('../package.json')

const root = path.join(__dirname, '..')
const dist = path.join(root, 'dist')
const run = (cmd) => execSync(cmd, { cwd: root, stdio: ['ignore', 2, 2] })

fs.rmSync(dist, { recursive: true, force: true }) // never ship an old map
if (!fs.existsSync(path.join(root, 'node_modules'))) run('npm ci')
run('npm test')

const maps = fs.readdirSync(dist).filter((f) => f.endsWith('.w3x'))
if (!maps.length) throw new Error('no .w3x files were built')
const files = maps.map((f) => {
  const name = f.replace(/\.w3x$/, `-v${version}.w3x`)
  fs.copyFileSync(path.join(dist, f), path.join(dist, name))
  return { path: path.join('dist', name), type: 'file', platform: null }
})
console.log(JSON.stringify(files))
