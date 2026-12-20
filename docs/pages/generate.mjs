import {readFileSync, writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const [root, kernel, out, frontend] = process.argv.slice(2)
const read = path => readFileSync(path, 'utf8')
const source = file => read(root + '/docs/pages/' + file)
const md = read(root + '/README.md')
const repo = 'https://github.com/pmarreck/fsearch'
const url = 'https://pmarreck.github.io/fsearch/README.html'
const html = text => execFileSync('pandoc',['-f','gfm','-t','html5','--wrap=none'],{input:text,encoding:'utf8'})
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const lead = md.split('\n# FSearch\n\n')[1].split('\n\n')[0]
const example = md.split('```console\n')[1].split('\n```')[0]
const [query] = example.split("'").slice(1)
const start = md.split(example+'\n```\n\n')[1].split('\n```\n')[0]+'\n```'
const globs = md.split('#### Extended glob syntax\n')[1].split('\nExamples:')[0]
const files = JSON.parse(source('files.json'))
const symbols = new Map()
function icon(name) {
    if (!symbols.has(name)) symbols.set(name,readFileSync('lucide/icons/'+name+'.svg').toString('base64'))
    return '<i class="icon '+name+'" aria-hidden="true"></i>'
}
const presets = [[query,'Images'],['glob:**/*.{c,h}','C sources'],['ext:json','JSON'],
    ['case:Logo','Exact case'],['regex:^r.*','Regex']]
const pieces = {
    REPO:repo, URL:url, PREVIEW:new URL('preview.png',url).href,
    DESCRIPTION:escape(lead.split('.\n')[0]+'.'),
    META: JSON.stringify({schema:1,kind:'guide',title:'FSearch CLI',language:'en',
        sources:['README.md','docs/pages/files.json','src/fsearch_glob.c'].map(p=>repo+'/blob/master/'+p)})
        .replaceAll('<','\\u003c'),
    ICON:icon('search'), EXTERNAL:icon('arrow-up-right'), FOLDER:icon('folder-open'),
    TERMINAL:icon('terminal'), SHIELD:icon('shield-check'),
    STYLE:source('style.css'), LEAD:html(lead), EXAMPLE:escape(example), START:html(start), GLOBS:html(globs),
    COUNT:files.length,
    FILES:files.map(path => {
        const name = path.slice(path.lastIndexOf('/')+1)
        const dir = path.slice(0,-name.length)
        const symbol = /\.(png|jxl)$/.test(name) ? 'file-image' : 'file-text'
        return '<li data-path="'+escape(path)+'">'+icon(symbol)+'<span>'+escape(name)+
            ' <small>'+escape(dir)+'</small></span>'+icon('check')+'</li>'
    }).join('\n'),
    PRESETS:presets.map(([value,label])=>'<button type="button" data-query="'+escape(value)+'">'+label+'</button>').join(''),
    LICENSES:escape(['FSearch',read(root+'/LICENSE'),'PCRE2',read(kernel+'/LICENCE.md'),
        'ghostty-web',read('package/LICENSE'),'Lucide',read('lucide/LICENSE')].join('\n')),
    WASM:readFileSync(kernel+'/kernel.wasm').toString('base64'),
    GHOSTTY:read('package/dist/ghostty-web.umd.cjs'),
    ELM:read(frontend+'/demo.js').replaceAll(/<\/script/gi,'<\\/script'),
    MODULE:['search','terminal','demo'].map(n=>source(n+'.mjs')).join('\n')
}
for (const name of ['rotate-ccw','corner-down-left','copy']) icon(name)
for (const [name,bytes] of symbols)
    pieces.STYLE += '\n.icon.'+name+'{--icon:url(data:image/svg+xml;base64,'+bytes+')}'
const page = source('page.html').replace(/@@([A-Z]+)@@/g, (_,name) => {
    if (!Object.hasOwn(pieces,name)) throw Error('Missing '+name)
    return pieces[name]
})
writeFileSync(out+'/README.html',page)
