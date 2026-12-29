import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']})
const page = await browser.newPage({
  baseURL:'http://127.0.0.1:4321',
  viewport:{width:1920,height:947}
})
const errors = []
page.on('pageerror', e => errors.push(e.message))

async function visibleIntro() {
  await page.locator('html.intro-on.motion-ready [data-run]').waitFor()
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
  const dialog = await page.locator('[data-intro-term]').boundingBox()
  const top = await page.evaluate(() => scrollY)
  console.log({top, dialog})
  assert.equal(top, 0, 'intro must remain at the top of the document')
  assert.ok(dialog && dialog.y >= 0 && dialog.y + dialog.height <= 947)
}

async function scrollDown() {
  await page.evaluate(() => window.scrollTo({top:1350,behavior:'instant'}))
}

try {
  await page.goto('/')
  await visibleIntro()
  // Simulate the late scroll offset observed in the in-app browser.
  await scrollDown()
  await visibleIntro()
  await page.locator('[data-sound-choice=off]').click()
  await page.locator('[data-skip]').click()
  await page.waitForSelector('html:not(.intro-on):not(.lenis-stopped)',{timeout:25000})
  await scrollDown()
  await page.waitForFunction(() => scrollY > 1200)
  await page.reload()
  await visibleIntro()
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('html.intro-skip')
  await scrollDown()
  await page.waitForFunction(() => scrollY > 1200)
  assert.deepEqual(errors,[])
  console.log('Intro positioning, skip, reload and reduced motion passed.')
} finally {
  await browser.close()
}
