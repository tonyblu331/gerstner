# Stride audit and implementation notes

The base is tonyblu331/gerstner at c3e94d9eed250fb3c1bc4ab11e175e8460820555. The restored Git tree matched c247a6a113f1e28cf4df57cf5f6c42e7994de5ca. Work was done locally. This is a patch candidate for 0.2.0, with no version change.

## Inventory and decisions

| Work      | Finding                                                                                                                                                                                                         | Decision and check                                                                                                                                                                                                                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-001     | The root and playground are private. The public packages are gerstner and @gerstner/debug. CLI code belongs to gerstner.                                                                                        | Keep two packages. See verification/inventory.json for versions, exports, dependencies and scripts.                                                                                                                                                                                                                             |
| G-002     | Historical phase boards describe several different APIs. The project brief references FORMULAS.md, TYPOGRAPHY.md and gerstner-full-spec.html, absent from this tree.                                            | Use the actual manifests, current generator, measured DOM and tests. Treat the historical boards as planning context. See PROGRAMME.md for coordinates and proposed compiler boundaries.                                                                                                                                        |
| G-003     | The initial frozen install failed on five stale debug dependencies. The original seven unit files passed following lock reconciliation. Browser tests addressed missing reference IDs at the real-estate route. | Refresh lockfile, isolate nine reference scenes, point showcase tests to the right route, measure width and count instead of a red background. Keep the original geometry tolerances.                                                                                                                                           |
| G-004–005 | The old CLI path, debug observer, Stride entry points and type targets did not match build output.                                                                                                              | Emit named entries and declaration files. Remove source-only publication conditions. Build, pack with pnpm and install both tarballs offline. tests/pack.sh checks every declared condition path, imports JavaScript, resolves CSS/JSON, and invokes the CLI.                                                                   |
| G-006     | Baseline playground build produced 65.30 kB CSS and 82.91 kB JS, gzip 11.95 and 18.24 kB.                                                                                                                       | Use the build log for the revised playground including fixtures. Benchmark timings include forced layout, DOM creation and reads on a shared host. They are not production frame budgets.                                                                                                                                       |
| G-007–008 | The README advertised Tailwind-only aliases across both surfaces and an incorrect debug package. Generated view helpers duplicated responsive counts.                                                           | Keep the CLI generators, regenerate both helper files, consolidate view counts in Stride, remove stale general guidance. Keep legacy aliases for existing projects. Use the root pnpm version in CLI CI. Run Playwright and the geometry matrix on Ubuntu 24.04 with Node 24. The fast workflow also gained a terminal newline. |
| G-009–010 | The TypeScript shell assumed that its minimum frame was the final inset. A shell measured its ancestor with cqi during its own track sizing.                                                                    | Center capped content and size tracks against the grid content box. Resolve the effective gap before calculating stride. The browser-verified example at 2100 px with an 1100 px cap starts at 500 px.                                                                                                                          |
| G-011     | An edge alias alone cannot express a fractional location.                                                                                                                                                       | Keep the aliases. Add anchorPx to internal math and two CSS classes for single-track items.                                                                                                                                                                                                                                     |
| G-012     | Inline-size containment disabled native subgrid. Percentage gutters also produced inherited gaps of zero in WebKit.                                                                                             | Remove containment on exact children. Resolve the inherited gap from the parent query container. Measure full spans and a 3–7 slice.                                                                                                                                                                                            |
| G-013     | Breakout names historically use l/r.                                                                                                                                                                            | Keep their logical meanings. The l helper goes from full-start to content-end, r goes from content-start to full-end. A signed offset may bleed outside its track.                                                                                                                                                              |
| G-014–015 | Local sizing, viewport sizing and axes must be tested separately.                                                                                                                                               | Exercise grid widths within a fixed viewport and responsive widths with fluid defaults. Test horizontal-tb and vertical-rl with both directions. Normalize snapshot inline size to the content box.                                                                                                                             |
| G-016–018 | Source-string parity alone missed runtime differences.                                                                                                                                                          | Add seeded closure tests and browser measurements against core.ts. Compare the same independent DOM edges to the same predictions in vanilla and built Tailwind.                                                                                                                                                                |

## Using the anchors

```html
<div class="g-shell">
  <span class="g-anchor col-start-3" style="--g-fraction: calc(1 / 3); --g-offset: -3px">A</span>
  <span class="g-gutter-anchor col-start-7" style="--g-fraction: 0.625">B</span>
</div>
```

Both start in a single column. B uses the gap after column seven. Supply a fraction in [0,1] and use only real gaps. CSS clamps fractions, while the core validator rejects an invalid request. The logical start margin consumes available space. Set a deliberate inline size on artwork that must extend past the track. Offsets follow inline direction. Parent overflow settings still control clipping.

The shell reserves two outer gaps. To avoid overflow when the frame is too small, the effective gap cannot exceed the centered inset. When all columns would have negative widths the gap shrinks to fit and tracks can reach zero. This is a design choice. Use a raw grid to keep gutters without a frame. A responsive change in column count is separate from that safety rule.

## Scope of the evidence

The matrix checks layout geometry, not every alias, all possible nesting depths or editor overlays. It uses empty markers so text overflow cannot masquerade as a grid error. The debug overlay still paints physical horizontal gradients. It is not a vertical-writing proof. The snapshot for a partial subgrid must not be treated as a general arbitrary-parent track parser. Typography and adaptive collections have smoke coverage, not the same numerical coverage as equal tracks. The planned compiler has no runtime in this batch.

## Reproduction

Use Node 24, pnpm 10.33.0 and Vite+ from the workspace. Install the Playwright browsers and their native libraries. The test runner accepts CHROME as an explicit Chromium executable override. Leave CHROME unset when running other engines.

```sh
pnpm install --frozen-lockfile
export PATH="$PWD/node_modules/.bin:$PATH"
vp check
vp test run --maxWorkers=1 --testTimeout=30000
pnpm -r run build
bash tests/pack.sh
playwright test --workers=1
for engine in chromium firefox webkit; do
  ENGINE=$engine node tests/geometry.cjs apps/playground/dist/assets/*.css
done
```

The original geometry comparison includes anchors that were not implemented on the original revision. Its failures therefore include missing features as well as regressions. Only the new revision was tested on WebKit. The 0.5 CSS px threshold applies per comparison. Timings in JSON are milliseconds. The playground exposes the reference route at /#/reference.
