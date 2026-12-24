// A map with its own package.json is released on its own version. Test maps have none.
const fs = require('fs')
const path = require('path')
module.exports = (map) => {
  const file = path.join(__dirname, '..', 'maps', map, 'package.json')
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).version : null
}
