// Usage: node scripts/release-package.js <map folder name>
// Homeboy release step: build and check one map, copy it to a file name with its version in it,
// and print that file as JSON on the last line. Homeboy attaches it to the GitHub release.
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const map = process.argv[2]
const root = path.join(__dirname, '..')
const version = require('./version')(map)
const { file } = JSON.parse(fs.readFileSync(path.join(root, 'maps', map, 'map.json'), 'utf8'))
const name = `${map}-v${version}.w3x`

fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true }) // never ship an old map
execSync(`node scripts/test-map.js ${map}`, { cwd: root, stdio: ['ignore', 2, 2] })
// The file has to sit inside the released folder. Its dist/ is ignored by git.
const out = path.join(root, 'maps', map, 'dist')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out)
fs.copyFileSync(path.join(root, 'dist', file), path.join(out, name))
console.log(JSON.stringify([{ path: path.join('dist', name), type: 'file', platform: null }]))
