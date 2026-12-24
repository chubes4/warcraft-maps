// Usage: node scripts/extract-api.js common.j Blizzard.j > scripts/wc3-api.json
// Records each function's argument count, and the names of globals.
const fs = require('fs')
const api = { functions: {}, globals: [] }
for (const file of process.argv.slice(2)) {
  let inGlobals = false
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const fn = line.match(/^\s*(?:constant\s+)?(?:native|function)\s+(\w+)\s+takes\s+(.*?)\s+returns/)
    if (fn) api.functions[fn[1]] = fn[2] === 'nothing' ? 0 : fn[2].split(',').length
    if (/^\s*globals\b/.test(line)) inGlobals = true
    else if (/^\s*endglobals\b/.test(line)) inGlobals = false
    else if (inGlobals) {
      const g = line.match(/^\s*(?:constant\s+)?\w+\s+(?:array\s+)?(\w+)\s*(?:=|$|\/\/)/)
      if (g) api.globals.push(g[1])
    }
  }
}
console.log(JSON.stringify(api))
