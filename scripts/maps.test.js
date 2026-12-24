// Builds and checks every map under maps/. node:test lets Homeboy count the results in CI.
const { test } = require('node:test')
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const run = (script, map) => {
  try {
    return execFileSync('node', [path.join(__dirname, script), map], { cwd: root, encoding: 'utf8', stdio: 'pipe' })
  } catch (e) {
    throw new Error(`${script} ${map} failed\n${e.stdout}${e.stderr}`)
  }
}

const maps = process.env.MAP ? [process.env.MAP] : fs.readdirSync(path.join(root, 'maps'))
for (const map of maps) {
  test(`${map} builds`, () => { console.log(run('build.js', map)) })
  test(`${map} passes its checks`, () => { console.log(run('check.js', map)) })
}
