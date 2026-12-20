// @big_o {"function":"pages::search","id":"catalog","n":"indexed filenames","work":"match calls","model":"O(n)"}
export async function createSearch(bytes, paths) {
    const module = await WebAssembly.compile(bytes)
    // No WASI imports or host capabilities.
    const {exports: api} = await WebAssembly.instantiate(module, {})
    api._initialize?.()
    const encoder = new TextEncoder()
    function put(text) {
        const bytes = encoder.encode(text)
        if (bytes.length > 255) throw Error('Input too long')
        new Uint8Array(api.memory.buffer, api.buffer(), bytes.length).set(bytes)
        return bytes.length
    }

    return query => {
        if (query.length > 96 || !/^[!-~]+$/.test(query) || /['"\x60]/.test(query))
            throw Error('Use a single ASCII term, up to 96 characters.')
        const [, forceCase, file, mode, value] =
            query.match(/^(case:)?(file:)?(?:(glob|regex|ext):)?(.*)$/)
        if (!value || (!mode && !/^[\w.-]+$/.test(value)))
            throw Error('Try a name, ext:, glob: or regex:.')
        const sensitive = Boolean(forceCase) || /[A-Z]/.test(value)
        let pattern = value
        if (mode === 'ext') {
            if (!/^\w+(;\w+)*$/.test(value)) throw Error('Try ext:png;jxl')
            pattern = '\\.(?:' + value.replaceAll(';','|') + ')$'
        }
        if (mode === 'glob') {
            for (const range of value.matchAll(/\{([^{}]*\.\.[^{}]*)\}/g)) {
                const pair = range[1].match(/^(\d{1,3})\.\.(\d{1,3})$/)
                if (!pair || Math.abs(pair[1]-pair[2]) >= 32)
                    throw Error('Use at most 32 values between 0 and 999.')
            }
            if ((value.match(/\{/g) || []).length > 4 || value.includes('\\'))
                throw Error('Use up to four brace groups and no escapes in this demo.')
        }
        if (!api.prepare(put(pattern), mode === 'glob', sensitive, !mode))
            throw Error('Invalid or oversized pattern.')
        const full = !file && (mode === 'glob' || value.includes('/'))
        return paths.filter(path => {
            const result = api.matches(put(full ? path : path.slice(path.lastIndexOf('/')+1)))
            if (result < 0) throw Error('Match limit reached. Simplify the pattern.')
            return result === 1
        })
    }
}
