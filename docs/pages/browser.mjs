import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium} = await import(process.env.PLAYWRIGHT + '/index.mjs')
const [path, preview] = process.argv.slice(2)
const url = path.startsWith('https:') ? path : pathToFileURL(path).href
const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
try {
    for (const width of [1280,390,320]) {
        const page = await browser.newPage({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800})
        const errors = []
        page.on('console', msg => {
            if (msg.type() === 'warning') console.warn(msg.text())
        })
        page.on('pageerror', error => errors.push(String(error)))
        await page.goto(url)
        await page.waitForFunction(()=>document.querySelector('#status').innerText !== 'CLI example')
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
        await page.click('[data-query="ext:json"]')
        assert.equal(await page.locator('.hit').count(),2)
        const query = page.locator('#query')
        for (const [text, count] of [['case:logo',0],['logo',1],['glob:**',22],['regex:[',0]]) {
            await query.fill(text)
            await query.press('Enter')
            assert.equal(await page.locator('.hit').count(),count)
        }
        assert.match(await page.textContent('#results'),/Invalid/)
        await page.click('#reset')
        assert.equal(await page.locator('.hit').count(),4)
        assert.equal(await query.inputValue(), 'glob:**/*.{png,jxl}')
        await page.click('a[href="#reference"]')
        assert.equal(page.url(),url+'#reference')
        await page.goBack()
        assert.equal(page.url(),url)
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
