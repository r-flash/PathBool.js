# PathBool.js

A low-level library for performing boolean operations on SVG paths.

## Demos

- [basic](https://r-flash.github.io/PathBool.js/demo.html)
- [animation](https://r-flash.github.io/PathBool.js/demo-animation.html)
- [shape builder](https://r-flash.github.io/PathBool.js/demo-shape-builder.html)

## Behavior choices

- **Open paths are not implicitly closed.** Boolean operations use the regions
  enclosed by the supplied segments; dangling portions are discarded. To close
  an open subpath, add `Z` after its last SVG command (before the next `M`, if
  any). With raw segment arrays, add a line from its end back to its start:
  `["L", end, start]` (see Usage below for details on segment arrays).
- **Internal consistency checks are development diagnostics.** Development builds
  favor throwing on detected library bugs over silently returning invalid
  geometry. Production builds omit these checks and may return an incorrect
  result if a library bug occurs. The checks do not detect every bug.

## Installation

```shell
npm install path-bool
```

## Building

```shell
npm run build
# Keep assertions in the full ESM and UMD bundles.
npm run build-dev
```

## Usage

See the `docs` directory or visit <https://r-flash.github.io/PathBool.js/>.

A snippet of possible usage:

```ts
import * as PathBool from "path-bool";

const square = PathBool.pathFromPathData("M0 0 H4 V4 H0 Z");
const triangle = [...PathBool.pathFromCommands([
    ["M", [2, 0]], ["L", [6, 0]], ["L", [2, 4]], ["Z"],
])];

const pathBoolean = new PathBool.PathBoolean([
    { path: square, fillRule: PathBool.FillRule.EvenOdd },
    { path: triangle, fillRule: PathBool.FillRule.NonZero },
]);

// Each operation reuses the arrangement built by the constructor.
const result = pathBoolean.get(PathBool.PathBooleanOperation.Union);
const fractured = pathBoolean.get(PathBool.PathBooleanOperation.Fracture);

console.log(result.map(path => PathBool.pathToPathData(path)));
console.log(result.map(path => [...PathBool.pathToCommands(path)]));
```

You can also supply segment arrays directly. Each segment includes its start point.
For example, the triangle’s first edge is `["L", [2, 0], [6, 0]]`.

The asymmetric operations generalize to more than two inputs by a left-fold
("first path vs. the rest"): `Difference` is the first path minus the union of
the others, `Exclusion` is the regions covered by an odd number of paths, and
`Division` returns the faces of the first path.

### Shape builder

For interactive "shape builder" tools, the same `PathBoolean` object exposes the
arrangement's atomic regions as an ordered list (the same regions `Fracture`
returns), then merges any chosen subset of them into a single outline:

```ts
const pathBoolean = new PathBool.PathBoolean([
    { path: pathA, fillRule: fillRuleA },
    { path: pathB, fillRule: fillRuleB },
]);

// One Path per atomic region; render these as the selectable pieces.
const faces = pathBoolean.getFaces();

// Merge the regions the user picked (by index into `faces`) into one shape,
// tracing the outline of their union, with holes where appropriate.
const shape = pathBoolean.buildShape([0, 2, 5]);
```

See `docs/demo-shape-builder.html` for a clickable example.

## Testing

Testing accounts for the majority of the codebase and therefore deserves its
own document. Extracting the testing framework into a separate repository is
a possible future task. (Let me know if you want to test your own SVG or
vector-processing project, and I'll prioritize it.)

See [TESTING.md](TESTING.md) for test suites, corpora, fuzzing and benchmarks.

## License

MIT License

Copyright © 2024 Adam Platkevič
