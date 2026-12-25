// The map's own Lua: war3map.lua, or for a larger map the files in script/, joined in the order of their names.
// Returns [{ name, text }]. Joined as they are, so every file ends with a line break.
const fs = require('fs'), path = require('path')
module.exports = (dir) => {
  const folder = path.join(dir, 'script')
  if (!fs.existsSync(folder)) return [{ name: 'war3map.lua', text: fs.readFileSync(path.join(dir, 'war3map.lua'), 'utf8') }]
  // Both at once means that a merge brought the old file back. Its changes would be lost in silence.
  if (fs.existsSync(path.join(dir, 'war3map.lua'))) throw new Error(`${dir} has a script folder and a war3map.lua. Move the changes to the folder and delete the file.`)
  const names = fs.readdirSync(folder).filter((n) => n.endsWith('.lua')).sort()
  return names.map((name) => {
    const text = fs.readFileSync(path.join(folder, name), 'utf8')
    if (!/^\d\d-/.test(name) || !text.endsWith('\n')) throw new Error(`${name} needs a number of two digits in front and a line break at the end`)
    return { name, text }
  })
}
