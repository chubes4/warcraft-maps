// Runs a map's Lua tests at the same time, each in a fresh engine: one process per core, up to 8. JOBS=<number> changes that.
const os = require('os')
const { fork } = require('child_process')
const { LuaFactory } = require('wasmoon')

const factory = new LuaFactory()
async function runLua(chunks) {
  const lua = await factory.createEngine()
  try {
    let result
    for (const chunk of chunks) result = lua.doStringSync(chunk)
    return result || ''
  } finally {
    lua.global.close()
  }
}

// chunks: the Lua that defines TESTS. A test with one of the words in its name runs, or all of them without words.
async function runTests(chunks, words = '') {
  const all = await runLua([...chunks, 'local n = {}; for k in pairs(TESTS) do n[#n + 1] = k end; table.sort(n); return table.concat(n, "\\n")'])
  const names = all.split('\n').filter((name) => words.split('|').some((word) => name.includes(word)))
  if (!names.length) throw new Error(`no test is named like "${words}"`)
  const long = (name) => name.startsWith('a computer player of the') // these start first, so that no core waits for one at the end
  names.sort((a, b) => long(b) - long(a))
  const jobs = Math.max(1, Math.min(Number(process.env.JOBS) || Math.min(8, os.availableParallelism()), names.length))
  let failed = 0
  await Promise.all(Array.from({ length: jobs }, () => new Promise((resolve, reject) => {
    const child = fork(__filename)
    let current
    const next = () => {
      current = names.shift()
      if (current) child.send({ name: current })
      else child.disconnect()
    }
    child.on('error', reject)
    child.on('exit', (code) => (current ? reject(new Error(`the process running "${current}" stopped with ${code}`)) : resolve()))
    child.on('message', ({ ok, text }) => {
      if (ok) console.log(text)
      else { failed++; console.error(text) }
      next()
    })
    child.send({ chunks })
    next()
  })))
  if (failed) throw new Error(`${failed} tests failed`)
}

if (require.main === module) {
  let chunks
  process.on('message', async (message) => {
    if (message.chunks) { chunks = message.chunks; return }
    const { name } = message, start = Date.now()
    try {
      const notes = await runLua([...chunks, `NOTES = ''; local ok, err = pcall(TESTS[ [[${name}]] ]); if not ok then error(tostring(err) .. "\\n" .. NOTES, 0) end return NOTES`])
      process.send({ ok: true, text: `${notes ? notes.trimEnd() + '\n' : ''}ok: ${name} (${Date.now() - start} ms)` })
    } catch (e) { process.send({ ok: false, text: `FAILED: ${name}\n${e.stack || e}` }) }
  })
}
module.exports = { runLua, runTests }
