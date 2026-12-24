// Usage: node scripts/test-map.js <map folder name>. Builds and checks one map, for its Homeboy release.
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const root = path.join(__dirname, '..')
if (!fs.existsSync(path.join(root, 'node_modules'))) execSync('npm ci', { cwd: root, stdio: ['ignore', 2, 2] })
execSync('node --test scripts/maps.test.js', { cwd: root, stdio: 'inherit', env: { ...process.env, MAP: process.argv[2] } })
