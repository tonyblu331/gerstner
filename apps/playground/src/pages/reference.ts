// Browser contract fixtures are isolated from editorial routes.
export function render() {
  const readCols = () =>
    getComputedStyle(document.documentElement).getPropertyValue('--g-cols').trim()
  // Module evaluation can precede completion of the extracted stylesheet.
  if (document.readyState !== 'complete') {
    window.addEventListener(
      'load',
      () => {
        const label = document.querySelector('[data-testid="token-readout"] strong')
        if (label) label.textContent = readCols()
      },
      { once: true },
    )
  }
  const cards = [
    'Type',
    'A longer caption that wraps over several lines as the collection narrows.',
    'Image',
  ]
    .map((label) => `<article class="card">${label}</article>`)
    .join('')
  return `<main>
  <aside data-testid="token-readout"><span class="token-chip">Columns <strong>${readCols()}</strong></span></aside>
  <section data-testid="scene-shell-vs-raw">
    <div class="g-shell"><div class="g-content" data-testid="shell-card">Framed content</div></div>
    <div class="g"><div class="g-full" data-testid="raw-band">Full width</div></div>
  </section>
  <section data-testid="scene-rhythm">
    <h1 class="g-display" data-testid="display-sample">A programme for typography across the entire width of a responsive page</h1>
    <h2 class="g-heading" data-testid="heading-sample">How a narrow measure changes a long heading</h2>
    <p class="g-prose" data-testid="prose-sample">The leading follows the type size.</p>
  </section>
  <section data-testid="scene-viewport"><div data-testid="viewport-safe" style="min-block-size:100svh">Small viewport</div></section>
  <section data-testid="scene-zones" class="g-shell">
    <div class="g-breakout-l" data-testid="breakout-left">Start</div>
    <div class="col-from-content-start col-to-full-end" data-testid="from-band">End</div>
  </section>
  <section class="g-shell" data-testid="placement-parent">
    <div class="col-start-2 col-end-6" data-testid="placement-numeric">2 to 6</div>
    <div class="col-from-gutter-6 col-to-gutter-9" data-testid="placement-gutter">Gutter</div>
    <div class="col-from-content-start col-to-full-end" data-testid="placement-breakout">Bleed</div>
  </section>
  <section class="g" data-testid="scene-exact">
    <div class="col-start-3" data-testid="marker-3">3</div><div class="col-start-7" data-testid="marker-7">7</div>
    <div class="g-sub" data-testid="exact-child"><span class="col-start-3" data-testid="exact-a">A</span><span class="col-start-7" data-testid="exact-b">B</span></div>
  </section>
  <section class="g" data-testid="scene-approximate">
    <div class="col-start-7" data-testid="approx-marker-7">7</div>
    <div class="g g-view-3 g-full" data-testid="approx-child"><div class="col-start-2" data-testid="approx-b">Second third</div></div>
  </section>
  <section data-testid="scene-independent"><div class="g g-align-independent" data-testid="independent-grid">Independent</div></section>
  <section data-testid="scene-adaptive"><div class="g-fit" data-testid="fit-grid">${cards}</div><div class="g-fill" data-testid="fill-grid">${cards}</div></section>
  <section data-testid="scene-scope-overrides"><div class="g" style="--g-cols:6" data-testid="override-scope">Six columns</div></section>
  </main>`
}
