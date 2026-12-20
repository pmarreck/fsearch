const q = s => document.querySelector(s)
const list = q('#files')
const rows = Array.from(list.children)
const paths = rows.map(row => row.dataset.path)
const presets = document.querySelectorAll('[data-query]')

async function load() {
    const bytes = Uint8Array.from(atob(q('#kernel').textContent), c => c.charCodeAt(0))
    const search = await createSearch(bytes, paths)
    const draw = await openTerminal(q('#tty'))
    q('#live').hidden = q('.shortcuts').hidden = q('#reset').hidden = false
    q('#example').hidden = true
    q('#status').textContent = 'Local WASM'
    const copy = q('#copy')
    copy.onclick = async () => {
        try {
            await navigator.clipboard.writeText(q('#command').textContent)
            q('#status').textContent = 'Copied'
        } catch {
            getSelection().selectAllChildren(q('#command'))
            q('#status').textContent = 'Selected'
        }
    }

    // @big_o {"function":"pages::display","id":"fixture","n":"files","work":"row visits","model":"O(n)"}
    function display(query) {
        let matches = [], message
        try {
            matches = search(query)
        } catch (err) {
            message = err instanceof WebAssembly.RuntimeError ? 'Pattern too complex.' : err.message
        }
        q('#status').textContent = 'Local WASM'
        const count = matches.length + (matches.length === 1 ? ' match' : ' matches')
        q('#count').textContent = matches.length + ' / ' + paths.length + ' files'
        q('#command').textContent = message ? 'fsearch --cli --search' : "fsearch --cli --search '" + query + "'"
        copy.hidden = Boolean(message)
        const hits = new Set(matches)
        const rest = [], found = []
        for (const row of rows) {
            const hit = hits.has(row.dataset.path)
            row.classList.toggle('hit', hit)
            ;(hit ? found : rest).push(row)
        }
        list.replaceChildren(...found, ...rest)
        list.scrollTop = 0
        const summary = message || count + (matches.length > 4 ? ' (first 4 shown)' : '.')
        q('#results').textContent = [...matches, summary].join('\n')
        draw([...matches.slice(0,4), '\x1b[' + (message ? '33' : '32') + 'm' + summary + '\x1b[0m'])
    }
    controls(q('#query'),display,presets[0].dataset.query)
}

load().catch(error => {
    console.warn('Static FSearch example:', error.message)
    q('#live').hidden = q('.shortcuts').hidden = q('#reset').hidden = true
    q('#example').hidden = false
    q('#status').textContent = 'Static example'
})
