const q = selector => document.querySelector(selector)
const files = Array.from(document.querySelectorAll('#files li'), row => row.dataset.path)
const presets = Array.from(document.querySelectorAll('[data-query]'), item =>
    ({query:item.dataset.query, label:item.textContent}))
let engine
try {
    const bytes = Uint8Array.from(atob(q('#kernel').textContent), c => c.charCodeAt(0))
    await GhosttyWeb.init()
    engine = await createSearch(bytes, files)
} catch (error) {
    console.warn('Static FSearch example:', error.message)
}

const {ports} = Elm.Main.init({
    node: q('.workspace'),
    flags: {files, presets, initial:presets[0].query, example:q('#example').textContent, available:Boolean(engine)}
})
ports.search.subscribe(({id, query}) => {
    try {
        const matches = engine(query)
        ports.response.send({id, matches})
    } catch (error) {
        ports.response.send({id, error:error instanceof WebAssembly.RuntimeError ? 'Pattern too complex.' : error.message})
    }
    q('#files').scrollTop = 0
})
ports.copy.subscribe(async ({id, command}) => {
    try {
        await navigator.clipboard.writeText(command)
        ports.copied.send({id, ok:true})
    } catch {
        if (q('#command').textContent === command) getSelection().selectAllChildren(q('#command'))
        ports.copied.send({id, ok:false})
    }
})
if (engine && matchMedia('(pointer:fine) and (min-width:881px)').matches && !location.hash) {
    q('#query').focus({preventScroll:true})
    q('#query').select()
}
