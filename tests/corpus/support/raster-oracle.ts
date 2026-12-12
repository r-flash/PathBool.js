import { Resvg } from "@resvg/resvg-js";
import * as cheerio from "cheerio";
import * as fs from "node:fs";
import * as path from "node:path";

import type { Path } from "../../../src/index";
import { signedArea, originFor } from "../../support/area";
import {
    correctRadii,
    decode,
    translatedData,
    transform,
} from "../tools/geometry.cjs";
import {
    checkComputationTime,
    readFixture,
    corpusOperations,
    parseFixtureInputs,
} from "./corpus";
import type { OpName } from "./corpus";

type PathBoolModule = typeof import("../../../src/index");

export function createOracle(
    PathBool: PathBoolModule,
    reuseArrangements = false,
) {
    const ops = corpusOperations(PathBool);

    // Outside the antialiased boundary band, the expected alpha is 0 or 255.
    // ALPHA_EPS allows small coverage errors near those two values.
    const ALPHA_EPS = 16;

    // How far the antialiased fringe of an input edge can reach. resvg's is one
    // pixel; two gives room for the result's own fringe to sit on top of it.
    const BAND_RADIUS = 2;

    const MAX_REPORTED_PIXELS = 4;
    // Test-workspace budget, not a geometry limit. Stop with an unresolved
    // result if zooming would exceed it; never turn an unjudgeable case green.
    const MAX_RASTER_PIXELS = 16 * 1024 * 1024;

    /* Rendering */

    type Mask = {
        width: number;
        height: number;
        alpha: Uint8Array;
    };

    let renderedPixels = 0;
    // The oracle renders outlines, so each face can use an empty font database.
    const renderOptions = { font: { loadSystemFonts: false } };
    function renderMask(svgCode: string): Mask {
        const rendered = new Resvg(svgCode, renderOptions).render();
        renderedPixels += rendered.width * rendered.height;
        const pixels = rendered.pixels;
        const alpha = new Uint8Array(rendered.width * rendered.height);
        for (let i = 0; i < alpha.length; i++) {
            alpha[i] = pixels[i * 4 + 3];
        }
        return { width: rendered.width, height: rendered.height, alpha };
    }

    // Place reference and result masks in the same local coordinate system.
    // resvg uses float32 coordinates and can lose small details at large offsets.
    function normalizeViewBox(svg: ReturnType<cheerio.CheerioAPI>) {
        const [x, y, width, height] = svg
            .attr("viewBox")!
            .trim()
            .split(/[\s,]+/)
            .map(Number);
        const extent = Math.max(width, height);
        const scale = 512 / extent;
        svg.attr("viewBox", `0 0 ${width * scale} ${height * scale}`);
        return { shift: [-x, -y] as [number, number], scale, extent };
    }

    function shiftPath(
        path: Path,
        [dx, dy]: [number, number],
        scale: number,
    ): Path {
        const at = (v: readonly number[]) =>
            [(v[0] + dx) * scale, (v[1] + dy) * scale] as [number, number];
        return path.map((seg) => {
            switch (seg[0]) {
                case "L":
                    return ["L", at(seg[1]), at(seg[2])];
                case "Q":
                    return ["Q", at(seg[1]), at(seg[2]), at(seg[3])];
                case "C":
                    return [
                        "C",
                        at(seg[1]),
                        at(seg[2]),
                        at(seg[3]),
                        at(seg[4]),
                    ];
                case "A":
                    return [
                        "A",
                        at(seg[1]),
                        seg[2] * scale,
                        seg[3] * scale,
                        seg[4],
                        seg[5],
                        seg[6],
                        at(seg[7]),
                    ];
            }
        }) as Path;
    }

    let outputFrame:
        | {
              source: string;
              code: string;
              shift: [number, number];
              extent: number;
              scale: number;
          }
        | undefined;

    function shiftedSvg(code: string, paths: Path[]): string {
        if (outputFrame?.source !== code) {
            // A partition may contain thousands of faces. Parse its source
            // once, retaining only the SVG frame needed to render each face.
            const $ = cheerio.load(code, { xml: true });
            const $svg = $("svg");
            const frame = normalizeViewBox($svg);
            $("path").remove();
            outputFrame = {
                source: code,
                code: $.html(),
                ...frame,
            };
        }
        const { shift, extent, scale } = outputFrame;
        const $ = cheerio.load(outputFrame.code, { xml: true });
        const $svg = $("svg");
        for (const p of paths) {
            const commands = PathBool.pathToCommands(
                shiftPath(p, shift, scale),
                scale * 1e-6 * Math.min(1, extent / 50),
            );
            const data = [...commands]
                .map((command) =>
                    command
                        .map((value) =>
                            Array.isArray(value)
                                ? value.join(",")
                                : typeof value === "boolean"
                                  ? Number(value)
                                  : value,
                        )
                        .join(" "),
                )
                .join(" ");
            // Unsplit output arcs may retain their original undersized radii.
            // Apply the SVG radius correction before rendering. Nonzero fill
            // makes an incorrectly wound hole visible in the output mask.
            $svg.append(
                `<path style="fill:#ff0000;fill-rule:nonzero" d="${correctRadii(data)}"/>`,
            );
        }
        return $.html();
    }

    function withOnly(code: string, keepId: "a" | "b"): string {
        // Render the selected input with the independent fixture parser so a
        // library parsing error cannot affect both sides of the comparison.
        const $ = cheerio.load(code, { xml: true });
        const selected = $(`#${keepId}`).clone();
        const svg = $("svg").first().empty();
        const { shift, scale } = normalizeViewBox(svg);
        const matrix = transform(selected.attr("transform"));
        const d = selected.attr("d") ?? "";
        const first = decode(d).commands.find((c) => c[0] === "M")?.[1] ?? [
            0, 0,
        ];
        matrix[4] =
            (matrix[0] * first[0] +
                matrix[2] * first[1] +
                matrix[4] +
                shift[0]) *
            scale;
        matrix[5] =
            (matrix[1] * first[0] +
                matrix[3] * first[1] +
                matrix[5] +
                shift[1]) *
            scale;
        selected.attr(
            "d",
            translatedData(correctRadii(d), -first[0], -first[1], scale),
        );
        selected.attr("transform", `matrix(${matrix.join(" ")})`);
        svg.append(selected);
        return $.html();
    }

    /* Boundary band */

    // Separable max filter: a pixel joins the band if any pixel within
    // BAND_RADIUS (Chebyshev) is partially covered by either input.
    function dilate(
        flags: Uint8Array,
        width: number,
        height: number,
        r: number,
    ) {
        const horizontal = new Uint8Array(flags.length);
        for (let y = 0; y < height; y++) {
            const row = y * width;
            for (let x = 0; x < width; x++) {
                let hit = 0;
                const lo = Math.max(0, x - r);
                const hi = Math.min(width - 1, x + r);
                for (let k = lo; k <= hi; k++) {
                    if (flags[row + k]) {
                        hit = 1;
                        break;
                    }
                }
                horizontal[row + x] = hit;
            }
        }

        const out = new Uint8Array(flags.length);
        for (let y = 0; y < height; y++) {
            const lo = Math.max(0, y - r);
            const hi = Math.min(height - 1, y + r);
            for (let x = 0; x < width; x++) {
                let hit = 0;
                for (let k = lo; k <= hi; k++) {
                    if (horizontal[k * width + x]) {
                        hit = 1;
                        break;
                    }
                }
                out[y * width + x] = hit;
            }
        }
        return out;
    }

    function boundaryBand(a: Mask, b: Mask): Uint8Array {
        const partial = new Uint8Array(a.alpha.length);
        for (let i = 0; i < partial.length; i++) {
            const pa = a.alpha[i];
            const pb = b.alpha[i];
            partial[i] =
                (pa > ALPHA_EPS && pa < 255 - ALPHA_EPS) ||
                (pb > ALPHA_EPS && pb < 255 - ALPHA_EPS)
                    ? 1
                    : 0;
        }
        return dilate(partial, a.width, a.height, BAND_RADIUS);
    }

    /* Comparison */

    type Mismatch = {
        count: number;
        considered: number;
        samples: string[];
    };

    function compare(
        expectedAlpha: Uint8Array,
        actualAlpha: Uint8Array,
        band: Uint8Array,
        width: number,
    ): Mismatch {
        let count = 0;
        let considered = 0;
        const samples: string[] = [];

        for (let i = 0; i < expectedAlpha.length; i++) {
            if (band[i]) continue;
            considered++;

            const want = expectedAlpha[i] >= 128;
            const got = actualAlpha[i] >= 128;
            if (want === got) continue;

            count++;
            if (samples.length < MAX_REPORTED_PIXELS) {
                samples.push(
                    `[${i % width}, ${Math.floor(i / width)}] expected ${
                        want ? "filled" : "empty"
                    }, got ${actualAlpha[i]}`,
                );
            }
        }

        return { count, considered, samples };
    }

    /*
 On failure, drop a coarse map next to the fixture. `#` is a pixel we got wrong,
 `.` is agreement, `~` is skipped boundary band. Cheap to produce, and enough to
 tell "the whole region is inverted" from "one sliver leaked".
*/
    function asciiMap(
        expectedAlpha: Uint8Array,
        actualAlpha: Uint8Array,
        band: Uint8Array,
        width: number,
        height: number,
    ): string {
        const cols = 64;
        const step = Math.max(1, Math.floor(width / cols));
        const lines: string[] = [];

        for (let y = 0; y < height; y += step * 2) {
            let line = "";
            for (let x = 0; x < width; x += step) {
                let wrong = false;
                let banded = false;
                for (let dy = 0; dy < step * 2 && y + dy < height; dy++) {
                    for (let dx = 0; dx < step && x + dx < width; dx++) {
                        const i = (y + dy) * width + x + dx;
                        if (band[i]) {
                            banded = true;
                            continue;
                        }
                        if (expectedAlpha[i] >= 128 !== actualAlpha[i] >= 128) {
                            wrong = true;
                        }
                    }
                }
                line += wrong ? "#" : banded ? "~" : ".";
            }
            lines.push(line);
        }

        return lines.join("\n");
    }

    function writeReport(
        dir: string,
        opName: string,
        body: string,
        oursSvg: string | null,
    ) {
        const out = path.join(dir, "test-results");
        fs.mkdirSync(out, { recursive: true });
        fs.writeFileSync(
            path.join(out, `${opName}-mismatch.txt`),
            body,
            "utf-8",
        );
        if (oursSvg !== null) {
            fs.writeFileSync(
                path.join(out, `${opName}-ours.svg`),
                oursSvg,
                "utf-8",
            );
            fs.writeFileSync(
                path.join(out, `${opName}-ours.png`),
                new Uint8Array(
                    new Resvg(oursSvg, renderOptions).render().asPng(),
                ),
            );
        }
    }

    /* Per-case input masks, computed once and reused across the six operations. */

    type Inputs = {
        a: Mask;
        b: Mask;
        band: Uint8Array;
    };

    const inputCache = new Map<string, Inputs>();

    function inputsFor(dir: string, code: string): Inputs {
        let cached = inputCache.get(code);
        if (cached === undefined) {
            const a = renderMask(withOnly(code, "a"));
            const b = renderMask(withOnly(code, "b"));
            cached = { a, b, band: boundaryBand(a, b) };
            inputCache.set(code, cached);
        }
        return cached;
    }

    /* Expected masks */

    function combine(
        opName: OpName,
        a: Uint8Array,
        b: Uint8Array,
    ): Uint8Array | null {
        const out = new Uint8Array(a.length);
        switch (opName) {
            case "union":
                for (let i = 0; i < a.length; i++)
                    out[i] = Math.max(a[i], b[i]);
                return out;
            case "intersection":
                for (let i = 0; i < a.length; i++)
                    out[i] = Math.min(a[i], b[i]);
                return out;
            case "difference":
                for (let i = 0; i < a.length; i++)
                    out[i] = Math.min(a[i], 255 - b[i]);
                return out;
            case "exclusion":
                for (let i = 0; i < a.length; i++)
                    out[i] = Math.max(a[i], b[i]) - Math.min(a[i], b[i]);
                return out;
            default:
                // Division and Fracture are checked as partitions instead.
                return null;
        }
    }

    /* The check */

    let cachedDir: string | undefined;
    const reuse = reuseArrangements || process.env.PATH_BOOL_UNTIMED === "1";
    let arrangement:
        | {
              graph: InstanceType<PathBoolModule["PathBoolean"]>;
              buildMs: number;
          }
        | undefined;

    async function evaluate(
        dir: string,
        opName: OpName,
        renderScale = 1,
    ): Promise<string | null> {
        if (dir !== cachedDir) {
            cachedDir = dir;
            arrangement = undefined;
        }
        let { code, inputs } = readFixture(dir);
        if (renderScale !== 1) {
            const $ = cheerio.load(code, { xml: true }),
                svg = $("svg").first();
            svg.attr(
                "width",
                String(parseFloat(svg.attr("width")!) * renderScale),
            );
            svg.attr(
                "height",
                String(parseFloat(svg.attr("height")!) * renderScale),
            );
            code = $.html();
        }

        let result: Path[];
        let elapsed: number;
        try {
            const build = () => {
                const started = performance.now();
                const graph = new PathBool.PathBoolean(
                    parseFixtureInputs(PathBool, inputs),
                );
                return { graph, buildMs: performance.now() - started };
            };
            const { graph, buildMs } = reuse
                ? (arrangement ??= build())
                : build();
            const started = performance.now();
            result = graph.get(ops[opName]);
            elapsed = buildMs + (performance.now() - started);
        } catch (e) {
            const err = e as Error;
            return `threw ${err.name}: ${err.message}`;
        }

        const timingFailure = checkComputationTime(elapsed);
        if (timingFailure) return timingFailure;

        const { a, b, band } = inputsFor(dir, code);
        const { width, height } = a;

        const isPartition = opName === "division" || opName === "fracture";

        // For a partition the "actual" mask is the per-pixel sum of the faces'
        // coverages, so an overlap between two faces shows up as a value above 255.
        let actual: Uint8Array;
        let expectedAlpha: Uint8Array;
        const oursSvg = shiftedSvg(code, result);

        if (isPartition) {
            const faceCount = result.length;
            const faces = result
                .filter((face) => face.length)
                .map((face) => shiftedSvg(code, [face]));
            // Rendering needs serialized faces, not the graph and its vectors.
            // Retaining those objects makes every native-resource collection
            // traverse the entire arrangement again. Rebuild for a later op.
            result = [];
            arrangement = undefined;
            const sum = new Uint32Array(a.alpha.length);
            for (const face of faces) {
                const faceMask = renderMask(face);
                for (let i = 0; i < sum.length; i++)
                    sum[i] += faceMask.alpha[i];
                if (renderedPixels >= MAX_RASTER_PIXELS) {
                    // N-API releases completed native canvases between event
                    // loop turns. GC alone inside this synchronous partition
                    // loop queues finalizers without giving them time to run.
                    // Bound retained render work without dropping any faces.
                    const collect = (
                        globalThis as typeof globalThis & { gc?: () => void }
                    ).gc;
                    collect?.();
                    await new Promise<void>((resolve) => setImmediate(resolve));
                    renderedPixels = 0;
                }
            }

            expectedAlpha =
                opName === "division"
                    ? a.alpha
                    : combine("union", a.alpha, b.alpha)!;

            // Report an overlap distinctly from a hole: both break the partition,
            // but they are different bugs.
            let overlapping = 0;
            for (let i = 0; i < sum.length; i++) {
                if (!band[i] && sum[i] > 255 + ALPHA_EPS) overlapping++;
            }
            if (overlapping > 0) {
                writeReport(
                    dir,
                    opName,
                    `${faceCount} faces overlap on ${overlapping} pixels outside the boundary band.\n`,
                    oursSvg,
                );
                return `faces are not disjoint: ${overlapping} pixels are covered by more than one of the ${faceCount} returned faces`;
            }

            actual = new Uint8Array(sum.length);
            for (let i = 0; i < sum.length; i++) {
                actual[i] = Math.min(255, sum[i]);
            }
        } else {
            expectedAlpha = combine(opName, a.alpha, b.alpha)!;
            actual = renderMask(oursSvg).alpha;
        }

        // A thin region can lie entirely inside the excluded boundary band.
        // Retry at higher resolution if it has solid pixels but none can be
        // compared. Partially covered pixels along a shared edge can also
        // occur in a zero-area intersection, so they do not trigger a retry.
        let expectedFilled = 0;
        let expectedFilledOutsideBand = 0;
        for (let i = 0; i < expectedAlpha.length; i++) {
            if (expectedAlpha[i] < 255 - ALPHA_EPS) continue;
            expectedFilled++;
            if (!band[i]) expectedFilledOutsideBand++;
        }
        if (expectedFilled > 0 && expectedFilledOutsideBand === 0) {
            if (width * height * 4 <= MAX_RASTER_PIXELS)
                return evaluate(dir, opName, renderScale * 2);
            return (
                `the oracle cannot judge this case: the entire expected region ` +
                `(${expectedFilled} px) lies inside the boundary band at the raster workspace limit`
            );
        }

        const { count, considered, samples } = compare(
            expectedAlpha,
            actual,
            band,
            width,
        );

        if (count === 0) return null;

        writeReport(
            dir,
            opName,
            `${count} of ${considered} compared pixels disagree ` +
                `(${((100 * count) / Math.max(1, considered)).toFixed(2)}%).\n` +
                samples.map((s) => `  ${s}`).join("\n") +
                `\n\n# = wrong, . = agrees, ~ = boundary band (skipped)\n\n` +
                asciiMap(expectedAlpha, actual, band, width, height) +
                "\n",
            oursSvg,
        );

        return (
            `${count} of ${considered} compared pixels disagree with the ` +
            `${isPartition ? "partition" : "raster"} oracle ` +
            `(${((100 * count) / Math.max(1, considered)).toFixed(2)}%); ` +
            `first: ${samples[0]}. See ${path.join(dir, "test-results", `${opName}-mismatch.txt`)}`
        );
    }

    function compareWithClean(dir: string, opName: OpName): string | null {
        const original = readFixture(dir),
            clean = readFixture(path.join(dir, "clean"));
        const get = (fixture: typeof original) =>
            new PathBool.PathBoolean(
                parseFixtureInputs(PathBool, fixture.inputs),
            ).get(ops[opName]);
        const a = get(original),
            b = get(clean);
        const origin = originFor([...a, ...b]);
        const area = (paths: Path[]) =>
            paths.reduce((sum, p) => sum + Math.abs(signedArea(p, origin)), 0);
        const aa = area(a),
            ba = area(b);
        if (Math.abs(aa - ba) > 1e-7 * Math.max(aa, ba, 1e-30))
            return `Cleanup changed area: ${aa} vs ${ba}`;
        const lhs = renderMask(shiftedSvg(original.code, a)),
            rhs = renderMask(shiftedSvg(original.code, b));
        const band = boundaryBand(lhs, rhs);
        const mismatch = compare(lhs.alpha, rhs.alpha, band, lhs.width);
        return mismatch.count
            ? `Cleanup changed coverage on ${mismatch.count} pixels`
            : null;
    }

    return { evaluate, inputsFor, combine, compare, compareWithClean };
}
