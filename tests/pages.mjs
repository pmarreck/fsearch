import assert from 'node:assert/strict'
import {readFileSync, mkdirSync, writeFileSync, mkdtempSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'

const [page, binary] = process.argv.slice(2)
const md = readFileSync('README.md', 'utf8')
const example = md.match(/^```console\n\$ fsearch --cli --search '([^']+)'\n([\s\S]*?)\n```/m)
assert.ok(example, 'README must open with a runnable CLI search and its results')
const [, first, output] = example
const files = JSON.parse(readFileSync('docs/pages/files.json'))
assert.equal(new Set(files).size, 22)
const root = mkdtempSync(join(tmpdir(), 'fsearch-pages-'))
const env = {HOME: root, LANG:'C', PATH:process.env.PATH}
for (const key of ['CONFIG_HOME','DATA_HOME','STATE_HOME','CACHE_HOME','RUNTIME_DIR']) {
    env['XDG_'+key] = join(root,key)
    mkdirSync(join(root,key), {mode:0o700})
}
for (const path of files) {
    assert.match(path, /^\/demo\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-z]+$/)
    const name = join(root,path)
    mkdirSync(dirname(name), {recursive:true})
    writeFileSync(name,'')
}
const cwd = join(root,'demo')
const cli = (...args) => execFileSync(resolve(binary),args,{cwd,env,encoding:'utf8',stdio:'pipe'})
cli('config','roots','add',cwd,'--rescan')
const native = query => cli('--cli','--search',query).trim().split('\n').filter(Boolean)
    .map(path => path.slice(root.length))
assert.equal(native(first).join('\n'),output)
const html = readFileSync(page,'utf8')
assert.ok(html.includes(output))
assert.doesNotMatch(html,/@@[A-Z]+@@/)
const {createSearch} = await import('../docs/pages/search.mjs')
const kernel = Buffer.from(html.match(/id="kernel">([A-Za-z0-9+/=]+)</)[1], 'base64')
const search = await createSearch(kernel, files)
const presets = [...html.matchAll(/data-query="([^"]+)"/g)].map(m => m[1])
assert.equal(presets.length,5)
for (const q of [...presets, 'logo', 'ext:png', 'file:glob:*.md',
                 'case:glob:**/logo.png', 'glob:**/frame-{01..03}.png',
                 'glob:**/[a-z]*.json', 'regex:png$', 'absent']) {
    assert.deepEqual(search(q).sort(),native(q).sort(),q)
}
for (const bad of ['', 'a'.repeat(1000), 'regex:[', 'glob:**/{1..999999}', '; echo nope', 'size:>4mb']) {
    assert.throws(()=>search(bad),undefined,bad)
}
assert.deepEqual(search(first),output.split('\n'))
// The desktop parser treats malformed regexes as match-nothing. The
// single-term demo also clears its hits, but explains the error.
assert.deepEqual(native('regex:['),[])
assert.throws(()=>search('regex:['),/Invalid/)
assert.deepEqual(search('ext:rb').sort(),native('ext:rb').sort())
for (const copies of [1,2,4,8]) {
    const fixture = Array(copies).fill(files).flat()
    let reads = 0
    const measured = new Proxy(fixture, {
        get(target, key) {
            if (/^\d+$/.test(String(key))) reads++
            return Reflect.get(target,key)
        }
    })
    const scan = await createSearch(kernel, measured)
    assert.equal(scan(first).length, 4 * copies)
    assert.equal(reads, 22 * copies)
}
