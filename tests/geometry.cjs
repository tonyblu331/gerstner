const fs = require('node:fs')
const { chromium, firefox, webkit } = require('@playwright/test')
const { computeShellField, computeRawField } = require('../packages/gerstner/src/stride/core.ts')
const root = 'packages/gerstner/src/'
const css = ['stride/index', 'css/layout', 'css/helpers']
  .map((p) => fs.readFileSync(root + p + '.css', 'utf8'))
  .join('\n')
async function run() {
  const browser = await { chromium, firefox, webkit }[process.env.ENGINE || 'chromium'].launch(
    process.env.CHROME && (!process.env.ENGINE || process.env.ENGINE === 'chromium')
      ? { executablePath: process.env.CHROME }
      : {},
  )
  try {
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } })
    let seed = 2103
    function rnd() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 2 ** 32
    }
    const cases = []
    for (let i = 0; i < 240; i++) {
      const cols = [1, 2, 3, 4, 7, 12, 16, 24][i % 8],
        w = i < 8 ? 2100 : Math.floor(160 + rnd() * 2000),
        framePx = i % 13 === 0 ? 0 : Math.floor(rnd() * 70),
        gutterPx = 5 + rnd() * 24,
        maxInlinePx = 1100
      const shell = i % 3 !== 0,
        vertical = i % 5 === 0,
        rtl = i % 2 === 0
      const input = { cols, gutterPx, framePx, maxInlinePx }
      const geom = (shell ? computeShellField : computeRawField)(w, input)
      cases.push({ w, ...input, shell, vertical, rtl, geom, f: [1 / 3, 1 / 4, 5 / 8][i % 3] })
    }
    for (const surface of ['vanilla', ...(process.argv[2] ? ['tw4'] : [])]) {
      await page.setContent(
        '<style>' +
          (surface === 'vanilla' ? css : fs.readFileSync(process.argv[2], 'utf8')) +
          '</style>',
      )
      const result = await page.evaluate((cases) => {
        let worst = 0,
          checks = 0,
          failed = 0,
          examples = []
        const start = performance.now()
        for (const [i, c] of cases.entries()) {
          const { w, cols, gutterPx, framePx, maxInlinePx, shell, vertical, rtl, geom, f } = c
          const field = document.createElement('div')
          field.className = shell ? 'g-shell' : 'g'
          field.style.cssText =
            'writing-mode:' +
            (vertical ? 'vertical-rl' : 'horizontal-tb') +
            ';direction:' +
            (rtl ? 'rtl' : 'ltr') +
            ';inline-size:' +
            w +
            'px;--g-cols:' +
            cols +
            ';--g-gutter:' +
            gutterPx +
            'px;--g-frame:' +
            framePx +
            'px;--g-max-width:' +
            maxInlinePx +
            'px'
          const tracks = Array.from(
            { length: cols },
            (_, j) => '<i style="grid-column:col ' + (j + 1) + ';grid-row:1;block-size:2px"></i>',
          ).join('')
          field.innerHTML =
            tracks +
            '<div class="g-sub">' +
            tracks +
            '</div>' +
            (shell ? '<i class="g-breakout-l"></i><i class="g-breakout-r"></i>' : '') +
            '<i class="g-anchor" style="grid-column:col 1;--g-fraction:' +
            f +
            ';--g-offset:-3px"></i>' +
            (cols > 1
              ? '<i class="g-gutter-anchor" style="grid-column:col 1;--g-fraction:' + f + '"></i>'
              : '')
          document.body.replaceChildren(field)
          const box = field.getBoundingClientRect(),
            edge = vertical ? (rtl ? 'bottom' : 'top') : rtl ? 'right' : 'left'
          function check(actual, expected, label) {
            const error = Math.abs(actual - expected)
            checks++
            worst = Math.max(worst, error)
            if (!(error <= 0.5)) {
              failed++
              if (examples.length < 10) examples.push({ i, label, actual, expected })
            }
          }
          function rect(el) {
            const r = el.getBoundingClientRect()
            return [(r[edge] - box[edge]) * (rtl ? -1 : 1), vertical ? r.height : r.width]
          }
          for (const parent of [field, field.children[cols]])
            for (let j = 0; j < cols; j++) {
              const [x, size] = rect(parent.children[j])
              check(x, geom.lineStartPx[j], parent.className + ' start')
              check(size, geom.unitRawPx, 'size')
            }
          if (shell) {
            const [l, ls] = rect(field.querySelector('.g-breakout-l')),
              [r, rs] = rect(field.querySelector('.g-breakout-r'))
            check(l, 0, 'bleed')
            check(ls, geom.contentEndPx, 'end')
            check(r, geom.contentStartPx, 'start')
            check(r + rs, w, 'bleed')
          }
          check(
            rect(field.querySelector('.g-anchor'))[0],
            geom.contentStartPx + geom.unitRawPx * f - 3,
            'anchor',
          )
          if (cols > 1)
            check(
              rect(field.querySelector('.g-gutter-anchor'))[0],
              geom.contentStartPx + geom.unitRawPx + (geom.gapTotalPx / (cols - 1)) * f,
              'gutter',
            )
        }
        return { checks, failed, worst, examples, ms: performance.now() - start }
      }, cases)
      // Resize the viewport independently of a constrained parent. The child
      // inherits only tracks 3–7. Its first and last edges must still close.
      const fluid = { checks: 0, failed: 0, worst: 0 }
      for (const width of [320, 375, 636, 637, 768, 1090, 1091, 1440, 1600, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        for (const w of [width, Math.floor(width * 0.67)]) {
          const actual = await page.evaluate((size) => {
            document.body.innerHTML =
              '<div style="width:' +
              size +
              'px"><section class="g-shell"><div class="g-sub" style="grid-column:col 3 / col 8"><span style="grid-column:1;block-size:2px"></span><span style="grid-column:5;block-size:2px"></span></div></section></div>'
            const shell = document.querySelector('.g-shell'),
              origin = shell.getBoundingClientRect().left
            const [first, last] = shell.querySelectorAll('span')
            return [
              first.getBoundingClientRect().left - origin,
              last.getBoundingClientRect().right - origin,
            ]
          }, w)
          const model = computeShellField(w, {
            cols: 12,
            gutterPx: Math.max(14, Math.min(24, 0.022 * width)),
            framePx: Math.max(16, Math.min(80, 0.05 * width)),
            maxInlinePx: 1440,
          })
          const expected = [model.lineStartPx[2], model.lineStartPx[6] + model.unitRawPx]
          for (const [j, value] of actual.entries()) {
            const delta = Math.abs(expected[j] - value)
            fluid.checks++
            fluid.worst = Math.max(fluid.worst, delta)
            if (!(delta <= 0.5)) {
              fluid.failed++
              console.error({ surface, width, w, j, value, expected: expected[j] })
            }
          }
        }
      }
      await page.setViewportSize({ width: 1365, height: 900 })
      if (fluid.failed) process.exitCode = 1
      console.log(JSON.stringify({ surface, browser: browser.version(), ...result, fluid }))
      if (result.failed) process.exitCode = 1
    }
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
