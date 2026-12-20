// Output only. Ghostty owns this element's children; Elm supplies complete frames.
class SearchOutput extends HTMLElement {
    static observedAttributes = ['data-frame', 'data-status']

    connectedCallback() {
        this.inert = true
        const term = this.term = new GhosttyWeb.Terminal({
            cols: 40, rows: 9, fontSize: 14, fontFamily: '"Berkeley Mono","DejaVu Sans Mono",monospace',
            cursorBlink: false, disableStdin: true,
            theme: {background:'#193549', foreground:'#fff', green:'#9eff80', yellow:'#ffc600'}
        })
        // Suppress both the immediate and deferred focus from open().
        term.focus = () => {}
        term.open(this)
        this.removeAttribute('contenteditable')
        this.removeAttribute('tabindex')
        this.observer = new ResizeObserver(() => this.paint())
        this.observer.observe(this)
        this.paint()
    }

    disconnectedCallback() {
        this.observer.disconnect()
        this.term.dispose()
        this.term = null
        this.replaceChildren()
    }

    attributeChangedCallback() {
        if (this.term) this.paint()
    }

    paint() {
        const term = this.term
        const cell = this.querySelector('canvas').getBoundingClientRect().width / term.cols
        if (!cell) return
        const cols = Math.max(20, Math.floor(this.clientWidth / cell))
        term.resize(cols, cols < 36 ? 10 : 8)
        const lines = (this.dataset.frame || '').split('\n')
        const color = this.dataset.status === 'Error' ? '33' : '32'
        const summary = lines.pop()
        lines.push('\x1b[' + color + 'm' + summary + '\x1b[0m')
        // reset() can reuse uncleared cells in Ghostty Web 0.4. Erase the
        // display and home the cursor in the same write as the new contents.
        term.write('\x1b[?25l\x1b[2J\x1b[H' + lines.join('\r\n'))
    }
}
customElements.define('search-output', SearchOutput)
