# Reduced artwork regressions

Hand-maintained reductions of pinned artwork inputs. `inputs.json` stores exact
`PathBooleanInput[]` values; do not round coordinates or regenerate these from
library output. `original.svg` renders the same input geometry without rounding.
`case.json` retains exclusions for open-path cases. There is no blessed output.

| Directory                 | Source pair            | Failure preserved by the reduction                                                                           |
| ------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `bird`                    | `commons-160137822/03` | unrefined arc–cubic intersection; missing region and overlapping partitions                                  |
| `collapsed`               | `commons-80539109/00`  | cubic controls collapse when restoring the coordinate offset                                                 |
| `apollo-outer`            | `commons-80539109/02`  | distinct straight departures treated as tied                                                                 |
| `apollo-planar`           | `commons-80539109/01`  | subdivided cubic becomes the same straight run as an incident line                                           |
| `michael`                 | `commons-12810045/04`  | post-split endpoint snapping introduces unrepresented curved crossings                                       |
| `carol`                   | `commons-12810057/04`  | rounded straight cubic pieces remain separate from line edges                                                |
| `slovenia`                | `commons-33026825/05`  | paired intersection cuts discarded independently near endpoints                                              |
| `spacehab`                | `commons-18722157/06`  | inconsistent splitting near overlapping line fragments                                                       |
| `spacehab-endpoints`      | `commons-18722157/06`  | line endpoint coincidence incorrectly uses the stricter supporting-line overlap tolerance                    |
| `sao-paulo`               | `commons-173486308/00` | distant coordinate frame obscures small curve contacts                                                       |
| `opposite-departures`     | `commons-95373158/02`  | Straight edges almost half a turn apart were put in the wrong cyclic order.                                  |
| `collapsed-face`          | `commons-12476625/00`  | Every segment of a selected face collapsed after coordinate restoration, leaving an empty partition.         |
| `closed-cubic-closure`    | `commons-1748611/05`   | Rounded self-intersection parameters split a closed cubic near its exact endpoint and created an extra face. |
| `cubic-endpoint-crossing` | `commons-179098913/00` | A shallow cubic crossing merged with a shared endpoint, leaving an empty intersection.                       |

## Jest reproductions

[`artwork-regressions.test.ts`](../../artwork-regressions.test.ts)
reads the exact arrays above. The bird's area and raster checks run in an
assertion-stripped production worker; `npm test` builds that worker automatically.
Their expected results come from area identities and rendered input coverage,
without saved library output or downloaded artwork dependencies.

| Reported failure mode         | Reproduction in `artwork-regressions.test.ts`                                                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Non-planar face arrangement   | The named near-coincident-contact tests for `michael`, `carol`, `slovenia`, `spacehab`, `spacehab-endpoints`, `sao-paulo` and `apollo-planar`; both operand orders, all operations |
| Multiple exterior faces       | `nested outlines joined by a thin triangle have one exterior face` (`apollo-outer`)                                                                                                |
| Stack exhaustion              | `connected face traversal scales with the graph rather than the call stack`; synthetic intersecting bars, with independently calculated union, intersection and partition areas    |
| Degenerate output segments    | `restored outputs omit exactly collapsed segments`; checks `get`, `getFaces` and `buildShape`, and preserves a nontrivial closed cubic                                             |
| Area identity mismatch        | `reduced bird: production division-tiles-a` and `fracture-tiles-union`                                                                                                             |
| Partition orientation         | `reduced bird: production partition-orientation`; analytic signed areas detect reversed faces too small for raster checks                                                          |
| Missing filled regions        | The bird's production union, difference and exclusion checks, and the shared-endpoint cubics' production intersection check                                                        |
| Overlapping partition faces   | The bird's production division and fracture coverage checks                                                                                                                        |
| False interior cubic contacts | `nearly coincident cubics from commons-138187217/03 meet only at their endpoints`; uses the two exact cubic control polygons and checks both traversal directions                  |

Additional numerical fixes and safeguards have the following coverage:

| Behavior                                                                                  | Jest reproduction                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Refined arc–cubic parameters locate one common point                                      | `arc-cubic contact parameters locate the same point` in `artwork-regressions.test.ts`                                                                                                        |
| Ambiguous floating-point orientation signs                                                | `orientation resolves cancellation, underflow and overflow` in `artwork-regressions.test.ts`                                                                                                 |
| Straight cubic and quadratic curves keep polynomial speed, extrema and subdivision        | [`path-segment-parameterization.test.ts`](../../../unit/path-segment-parameterization.test.ts), with separate sampling, tangent, bounds and subdivision checks for each curve type           |
| Exact supplied endpoints survive sampling                                                 | Endpoint tests for lines, quadratics, cubics and arcs in `path-segment-parameterization.test.ts`                                                                                             |
| Collinear overshoots cancel through opposite traversals                                   | Cubic and quadratic `collinear overshoots` cases in `artwork-regressions.test.ts`; face counts and rectangle areas exclude zero-area extra faces                                             |
| Exact arc endpoint contacts and ignored point-lines                                       | The circle versus its cubic approximation in [`intersection-grouping.test.ts`](../../../unit/intersection-grouping.test.ts); checks both distinct contacts and total reports                 |
| Arc cuts near existing endpoints do not create extra partition faces                      | `dangling-01` and `dangling-02` in [`visual.test.ts`](../../../visual/visual.test.ts); committed division/fracture references                                                                |
| Cubic self-intersection cuts retain the enclosed loop                                     | [`closed-loop-cubic.test.ts`](../../closed-loop-cubic.test.ts) and [`scale-invariance.test.ts`](../../../properties/scale-invariance.test.ts); overlap and partition areas survive splitting |
| Invalid topology is diagnosed only when development checks are enabled                    | [`invariants.test.ts`](../../../unit/invariants.test.ts); non-planar rotation, multiple exterior faces and missing exterior face                                                             |
| Unresolved intersection parameters are diagnosed only when development checks are enabled | `intersection residual diagnostics` in `invariants.test.ts`; injected solver failure, with development checks on and off                                                                     |
