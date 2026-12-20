# Programme v1 • G-019 to G-022

Proposed compiler contract, pending implementation. The first consumer is a TS author describing a title, image and caption inside a responsive shell. The compiler emits ordinary CSS rules. The author retains the HTML, semantics, stacking and document order. No evaluation of user code during IR ingestion.

## G-019 • Dimensions and coordinate spaces

Use logical inline coordinates measured from the field content box. Positive points toward inline-end. A shell has outer and content edges. Raw grids have coincident edges. Grid column indices start at 1. Gutter k follows column k and exists only for 1 ≤ k < N. Grid line N+1 is an edge, never a column. A physical x or y measurement must be converted by an adapter with writing mode, direction and origin before entering the logical solver.

```ts
type Unit = 'px' | 'rem' | 'em' | 'lh' | 'cqi'
type Length = { value: number; unit: Unit }
type Ratio = { numerator: number; denominator: number }
type Edge = 'start' | 'end'
type Anchor =
  | { kind: 'column' | 'gutter'; field: string; index: number; at: Ratio }
  | { kind: 'boundary'; field: string; zone: 'outer' | 'content'; edge: Edge }
  | { kind: 'node'; id: string; edge: Edge }
type Point = { anchor: Anchor; offset?: Length }
```

Ratios are exact safe integers with positive denominator, reduced by gcd. Reject values outside [0,1]. All scalar values must be finite. Offsets can be negative. Clamp only physical spacing during layout. Reject invalid authored ratios. No implicit unit conversion, mixed-axis addition or implicit viewport fallback. Resolve rem against the document, em and lh against the receiving element and cqi against a known inline query container. Defer relative lengths to native CSS. If an expression needs an unavailable basis, give a diagnostic.

For width W, cap M, frame F, requested gap G and count N, the shell uses C = max(0,min(M,W−2F)), O = (W−C)/2 and g = min(G,O,C/max(1,N−1)). Raw uses C = W, O = 0 and g = min(G,W/max(1,N−1)). Column U = max(0,(C−(N−1)g)/N), stride S = U+g. Column k at fraction r maps to O+(k−1)S+rU. Gutter k maps to O+(k−1)S+U+rg. Add the signed offset last. Do not round intermediate results. Zero width is degenerate. A shell has gaps on both outer tracks, so a zero effective frame suppresses gaps. Use a raw grid for an unframed layout with gutters.

Exact subgrids inherit the parent slice including actual named lines. An independent field creates a new space. A view recalculates its own tracks and cannot promise equality. Never silently reinterpret an out-of-range reference after responsive collapse.

## G-020 • Wire schema

```ts
type Field =
  | { id: string; kind: 'shell'; cols: number; frame: Length; cap: Length; gap: Length }
  | { id: string; kind: 'raw'; cols: number; gap: Length }
  | { id: string; kind: 'subgrid'; parent: string; first: number; span: number }
type Placement = { id: string; field: string; start: Point; end?: Point }
type Variant = {
  container: string
  minInlinePx: number
  placements: Placement[]
}
type Programme = {
  version: 1
  fields: Field[]
  placements: Placement[]
  variants: Variant[]
}
```

Input is a strict JSON object. Reject duplicate keys, unknown fields, unsupported versions, invalid discriminants and non-finite numbers before normalization. A base placement defines each target exactly once. A variant replaces a whole placement by ID. It may reference only existing targets and an ancestor container. Per container apply matching min-inclusive variants in ascending threshold order. Equal thresholds conflict. For v1 reject competing containers overriding the same target. Omitted end means intrinsic sizing. The host binds IDs to elements independently of the IR. No arbitrary selectors, HTML strings or callbacks.

Canonical output orders fields parent-first and placements dependency-first, breaking ties by ASCII ID. Serialize normalized ratios, positive zero, stable object keys and no timestamps. A decode/encode cycle must preserve the bytes. Variant sorting must preserve precedence.

## G-021 • Identity and dependencies

IDs match `^[A-Za-z][A-Za-z0-9_-]*$`, case-sensitive, unique across fields and nodes per programme. Never derive IDs from array order, display copy or source offsets. An explicit rename patches declarations, bindings and references atomically. A paste allocates a new namespace and remaps internal references only. Provenance is a separate map keyed by ID and JSON Pointer with optional file and half-open UTF-8 byte range. Editing copy or moving a TSX component leaves the ID stable.

Build edges from each field to its parent, each placement to its field and each referenced node. Resolve forward references in two passes. Recompute the affected dependency closure for each distinct variant state. Reject cycles including self-loops and cycles introduced by a variant. A node reference must share a coordinate space or have an exact ancestor mapping. Reject unsupported CSS lowering explicitly. Invalidating a field dirties descendants and reverse dependents. Target O(V+E) graph validation per state plus deterministic sorting.

## G-022 • Validation and diagnostics

Return a tagged success containing normalized IR and warnings, or failure containing diagnostics without emitted CSS. Each diagnostic carries stable code, severity, JSON Pointer, node ID when known, related locations, message and actionable repair. Sort by pointer then code. Suppress dependent errors after a missing declaration. Never mutate source during validation.

| Code | Condition                         | Required repair                                           |
| ---- | --------------------------------- | --------------------------------------------------------- |
| G001 | Invalid version or shape          | Report expected shape and bad key                         |
| G002 | Invalid dimension, ratio or count | State unit or valid range                                 |
| G003 | Duplicate ID                      | Link both definitions                                     |
| G004 | Missing binding or reference      | Name missing ID                                           |
| G005 | Index outside active field        | Include active column count and variant                   |
| G006 | Unrelated coordinate spaces       | Identify common parent if available                       |
| G007 | Dependency cycle                  | Return the shortest discovered closed path with locations |
| G008 | Ambiguous responsive override     | Identify conflicting variants                             |
| G009 | Provably reversed span            | Show resolved start and end                               |
| G010 | Unsupported lowering              | Name required CSS capability and affected target          |
| W001 | Degenerate measured geometry      | Report measured width, gap and frame                      |

### Acceptance fixtures

- A 2,100 px shell capped at 1,100 px with two columns and a 20 px gutter starts at 500 px. Column 1 at one third minus 3 px resolves to 677 px. Gutter 1 at five eighths resolves to 1,052.5 px.
- For 12 columns, reject gutter 12 and permit the final content edge. A one-column field has no gutter anchors.
- Reorder declarations, reduce 2/6 to 1/3 and rename a source file. Semantic output must stay byte-identical.
- A caption targeting an unknown image yields only G004 at its reference. An image pointing back at the caption yields G007 with both source ranges.
- A subgrid spanning 3–7 inherits five columns. Reject its local column 6. A same-width independent grid cannot satisfy an exact reference.
- Validate immediately below, at and above every threshold. Test duplicate thresholds, reversed spans, missing bindings, vertical RTL and a cycle unique to one variant.
- Compare TS authoring, TSX extraction and JSON ingestion against the same golden diagnostics and normalized bytes before publishing any syntax.
