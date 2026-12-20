import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium} = await import(process.env.PLAYWRIGHT + '/index.mjs')
const [path, preview] = process.argv.slice(2)
const url = path.startsWith('https:') ? path : pathToFileURL(path).href
const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
try {
    for (const width of [1280,390,320,3440]) {
        const mobile = width < 800
        const page = await browser.newPage({viewport:{width,height:width===3440?1440:900},
            isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
        const errors = []
        page.on('console', msg => {
            if (msg.type() === 'error') errors.push(msg.text())
        })
        page.on('pageerror', error => errors.push(String(error)))
        await page.goto(url)
        const settled = expected => page.waitForFunction(n =>
            document.querySelectorAll('#files .hit').length === n &&
            !['','Searching...'].includes(document.querySelector('#results')?.textContent ?? ''),expected)
        await settled(4)
        assert.equal(await page.innerText('#status'),'Local WASM')
        assert.equal(await page.locator('#files .hit').count(),4,await page.textContent('#results'))
        assert.equal(await page.evaluate(()=>document.activeElement.id==='query'),width>800)
        assert.equal(await page.locator('#tty').getAttribute('contenteditable'),null)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        const canvas = page.locator('#tty canvas').first()
        await canvas.waitFor()
        await page.waitForFunction(()=>{
            const c = document.querySelector('#tty canvas')
            return c.getContext('2d').getImageData(0,0,c.width,c.height).data
                .filter((v,i)=>i%4===0 && v>130).length>200
        })
        if (width===1280 && preview) {
            await page.screenshot({path:preview,clip:{x:40,y:84,width:1200,height:630}})
        }
        if (process.env.SCREENSHOTS)
            await page.screenshot({path:process.env.SCREENSHOTS+'/'+width+'.png',fullPage:true})
        const preset = page.locator('[data-query="ext:json"]')
        if (mobile) await preset.tap()
        else await preset.click()
        await settled(2)
        assert.equal(await page.locator('.hit').count(),2)
        const query = page.locator('#query')
        // The accessible result and file count can be correct while the canvas
        // still displays paths from the previous search. Inspect painted cells.
        await query.fill('case:logo')
        await query.press('Enter')
        await page.waitForFunction(() => document.querySelector('#results').textContent === '0 matches.')
        const shortFrame = () => canvas.evaluate(async c => {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            const {width, height} = c
            const pixels = c.getContext('2d').getImageData(0,0,width,height).data
            let ink = 0, leftover = 0
            for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i] <= 100) continue
                const x = (i / 4) % width / devicePixelRatio, y = Math.floor(i / 4 / width) / devicePixelRatio
                if (y > 20 || x > 100) leftover++
                else ink++
            }
            return {ink, leftover}
        })
        const frame = await shortFrame()
        assert.equal(frame.leftover, 0, 'stale canvas pixels after a zero-result search')
        assert.ok(frame.ink > 40, 'zero-result summary was not painted')
        if (width === 1280) {
            for (const next of [320,1280]) {
                await page.setViewportSize({width:next,height:900})
                await page.waitForFunction(() => {
                    const tty = document.querySelector('#tty')
                    const drawn = tty.querySelector('canvas').getBoundingClientRect().width
                    return Math.abs(tty.clientWidth - drawn) < 12
                })
                assert.equal(await query.inputValue(),'case:logo')
                assert.equal(await page.evaluate(()=>document.activeElement.id),'query')
                assert.deepEqual(await shortFrame(),frame)
            }
        }
        for (const [text, count] of [['logo',1],['glob:**',22],['regex:[',0]]) {
            await query.fill(text)
            await query.press('Enter')
            await settled(count)
            assert.equal(await page.locator('.hit').count(),count)
        }
        assert.match(await page.textContent('#results'),/Invalid/)
        await query.fill('absent')
        await query.press('Enter')
        await page.waitForFunction(() => document.querySelector('#results').textContent === '0 matches.')
        assert.deepEqual(await shortFrame(),frame,'the same result must paint identically after an error')
        await query.fill('ext:rx')
        for (const key of ['Home','End','ArrowLeft','Delete','b','ArrowLeft','Backspace','r','Enter'])
            await query.press(key)
        await settled(2)
        assert.equal(await query.inputValue(),'ext:rb')
        assert.match(await page.textContent('#results'),/helper\.rb[\s\S]*reader\.rb/)
        await page.click('#reset')
        await settled(4)
        assert.equal(await page.locator('.hit').count(),4)
        assert.equal(await query.inputValue(), 'glob:**/*.{png,jxl}')
        await page.click('a[href="#reference"]')
        assert.equal(page.url(),url+'#reference')
        await page.goBack()
        assert.equal(page.url(),url)
        const licenses = page.locator('summary').last()
        assert.equal(await licenses.evaluate(s=>getComputedStyle(s).cursor),'pointer')
        await licenses.press('Enter')
        assert.equal(await licenses.evaluate(s=>s.parentElement.open),true)
        await licenses.press('Space')
        assert.equal(await licenses.evaluate(s=>s.parentElement.open),false)
        await page.goto(url+'#reference')
        await page.reload()
        await settled(4)
        assert.equal(await page.evaluate(()=>document.activeElement.id==='query'),false)
        assert.deepEqual(errors, [])
        await page.close()
    }
    for (const javaScriptEnabled of [false,true]) {
        const page = await browser.newPage({javaScriptEnabled,viewport:{width:390,height:800}})
        await page.addInitScript(()=>{globalThis.WebAssembly=undefined})
        await page.goto(url)
        const meta = page.locator('#frontmatter')
        assert.equal(await meta.count(),1)
        assert.equal(JSON.parse(await meta.textContent()).schema,1)
        assert.equal(await page.isVisible('#example'),true)
        assert.match(await page.innerText('#example'),/\/demo\/poster.jxl/)
        assert.equal(await page.isVisible('#live'),false)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
        await page.close()
    }
} finally {
    await browser.close()
}
