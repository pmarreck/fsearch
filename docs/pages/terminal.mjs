// Display-only terminal. A native input handles accessibility, selection and IMEs.
async function openTerminal(target) {
    await GhosttyWeb.init()
    const term = new GhosttyWeb.Terminal({
        cols: 40, rows: 8, fontSize: 14, fontFamily: '"Berkeley Mono","DejaVu Sans Mono",monospace',
        cursorBlink: false, disableStdin: true,
        theme: {background:'#193549', foreground:'#fff', green:'#9eff80', yellow:'#ffc600'}
    })
    term.open(target)
    target.inert = true
    target.removeAttribute('contenteditable')
    target.removeAttribute('tabindex')
    let lines = []
    const draw = () => {
        const cols = Math.max(20, Math.floor(target.clientWidth / 9))
        term.resize(cols, cols < 36 ? 9 : 8)
        term.reset()
        term.write('\x1b[?25l' + lines.join('\r\n'))
    }
    new ResizeObserver(draw).observe(target)
    return (next) => {lines = next; draw()}
}

function controls(input, submit, initial) {
    function run(value) {
        input.value = value
        submit(value)
        document.querySelectorAll('[data-query]').forEach(b =>
            b.setAttribute('aria-pressed', b.dataset.query === value))
    }
    input.onkeydown = e => {
        if (e.key === 'Enter' && !e.isComposing) run(input.value.trim())
    }
    document.querySelector('#go').onclick = () => run(input.value.trim())
    document.querySelector('#reset').onclick = () => run(initial)
    document.querySelectorAll('[data-query]').forEach(b =>
        b.onclick = () => run(b.dataset.query))
    run(initial)
    if (matchMedia('(pointer:fine) and (min-width:881px)').matches && !location.hash) {
        input.focus({preventScroll:true})
        input.select()
    }
}
