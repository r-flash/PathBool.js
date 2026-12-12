import type { Path } from "../../../src/index";
import type { PathSegment } from "../../../src/primitives/PathSegment";
import {
    getEndPoint,
    getStartPoint,
} from "../../../src/primitives/PathSegment";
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

    // A loop may close with a small gap from intersection arithmetic. Scale
    // the allowed gap with the drawing size and coordinate roundoff.
    function toleranceFor(extent: number, magnitude: number = extent): number {
        return (
            1e-6 * Math.min(1, extent > 0 ? extent / 50 : 1) +
            8 * Number.EPSILON * magnitude
        );
    }

    function extentOf(paths: Path[]): number {
        const points = paths.flatMap((p) =>
            p.flatMap(
                (seg) => seg.filter((v) => Array.isArray(v)) as number[][],
            ),
        );
        if (!points.length) return 0;
        let x0 = Infinity,
            y0 = Infinity,
            x1 = -Infinity,
            y1 = -Infinity;
        for (const [x, y] of points) {
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x);
            y1 = Math.max(y1, y);
        }
        let extent = Math.max(x1 - x0, y1 - y0);
        for (const p of paths)
            for (const seg of p)
                if (seg[0] === "A" && seg[2] && seg[3]) {
                    const phi = (seg[4] * Math.PI) / 180;
                    const dx = (seg[1][0] - seg[7][0]) / 2,
                        dy = (seg[1][1] - seg[7][1]) / 2;
                    const correction = Math.max(
                        1,
                        Math.hypot(
                            (Math.cos(phi) * dx + Math.sin(phi) * dy) / seg[2],
                            (-Math.sin(phi) * dx + Math.cos(phi) * dy) / seg[3],
                        ),
                    );
                    extent = Math.max(
                        extent,
                        2 *
                            Math.max(Math.abs(seg[2]), Math.abs(seg[3])) *
                            correction,
                    );
                }
        return extent;
    }

    function segmentPoints(seg: PathSegment): number[] {
        switch (seg[0]) {
            case "L":
                return [...seg[1], ...seg[2]];
            case "C":
                return [...seg[1], ...seg[2], ...seg[3], ...seg[4]];
            case "Q":
                return [...seg[1], ...seg[2], ...seg[3]];
            case "A":
                return [...seg[1], seg[2], seg[3], seg[4], ...seg[7]];
        }
    }

    function distance(a: readonly number[], b: readonly number[]): number {
        return Math.hypot(a[0] - b[0], a[1] - b[1]);
    }

    function magnitudeOf(paths: Path[]): number {
        let m = 0;
        for (const p of paths) {
            for (const seg of p) {
                for (const v of segmentPoints(seg)) {
                    if (Number.isFinite(v)) m = Math.max(m, Math.abs(v));
                }
            }
        }
        return m;
    }

    function checkFinite(paths: Path[]): string | null {
        for (let i = 0; i < paths.length; i++) {
            for (let j = 0; j < paths[i].length; j++) {
                const seg = paths[i][j];
                for (const v of segmentPoints(seg)) {
                    if (!Number.isFinite(v)) {
                        return `path ${i} segment ${j} (${seg[0]}) has a non-finite component: ${v}`;
                    }
                }
            }
        }
        return null;
    }

    /*
 A single returned `Path` may hold several closed loops back to back — an outer
 boundary followed by its holes — with no marker between them. A discontinuity
 therefore means "a new loop starts here", and the check is that the loop that
 just ended returned to where it began.
*/
    function checkLoopsClose(paths: Path[], tol: number): string | null {
        for (let i = 0; i < paths.length; i++) {
            const segs = paths[i];
            if (segs.length === 0) continue;

            let loopStart = getStartPoint(segs[0]);
            let loopStartIndex = 0;

            for (let j = 1; j <= segs.length; j++) {
                const prevEnd = getEndPoint(segs[j - 1]);
                const isLast = j === segs.length;
                const gap = isLast
                    ? Infinity
                    : distance(prevEnd, getStartPoint(segs[j]));

                if (gap <= tol) continue;

                // Either the path ended or a new loop began; the loop we were in
                // must have come back to its own start.
                const closureGap = distance(prevEnd, loopStart);
                if (closureGap > tol) {
                    return (
                        `path ${i} loop starting at segment ${loopStartIndex} does not close: ` +
                        `ends ${closureGap.toExponential(3)} away from its start (tolerance ${tol.toExponential(3)})`
                    );
                }

                if (!isLast) {
                    loopStart = getStartPoint(segs[j]);
                    loopStartIndex = j;
                }
            }
        }
        return null;
    }

    /*
 An empty region comes back as a single zero-segment path (and, for at least
 one fracture case, as a zero-length array); both are the library saying
 "nothing here" and are fine. An empty path sitting *alongside* real ones is
 not — that is a face that was selected and then produced no boundary.
*/
    function checkEmptyPaths(paths: Path[]): string | null {
        const empty = paths.filter((p) => p.length === 0).length;
        if (empty === 0 || empty === paths.length) return null;
        return `${empty} of ${paths.length} returned paths are empty while others are not`;
    }

    function checkNoDegenerateSegments(
        paths: Path[],
        tol: number = 0,
    ): string | null {
        for (let i = 0; i < paths.length; i++) {
            for (let j = 0; j < paths[i].length; j++) {
                const seg = paths[i][j];
                // Only flag a segment whose every point collapses to one place; a
                // cubic with coincident endpoints but distinct controls is a
                // legitimate loop.
                const pts: number[][] = [];
                switch (seg[0]) {
                    case "L":
                        pts.push(seg[1], seg[2]);
                        break;
                    case "C":
                        pts.push(seg[1], seg[2], seg[3], seg[4]);
                        break;
                    case "Q":
                        pts.push(seg[1], seg[2], seg[3]);
                        break;
                    case "A":
                        if (
                            Math.abs(seg[2]) <= tol ||
                            Math.abs(seg[3]) <= tol
                        ) {
                            return `path ${i} segment ${j} is an arc with a zero radius`;
                        }
                        pts.push(seg[1], seg[7]);
                        break;
                }
                if (pts.every((p) => distance(p, pts[0]) <= tol)) {
                    return `path ${i} segment ${j} (${seg[0]}) is degenerate: all points within ${tol.toExponential(3)}`;
                }
            }
        }
        return null;
    }

    const reuse = reuseArrangements || process.env.PATH_BOOL_UNTIMED === "1";
    type Inputs = ConstructorParameters<PathBoolModule["PathBoolean"]>[0];
    let cachedDir: string | undefined;
    let arrangements: {
        graph: InstanceType<PathBoolModule["PathBoolean"]>;
        buildMs: number;
    }[] = [];

    function build(inputs: Inputs) {
        const started = performance.now();
        const graph = new PathBool.PathBoolean(inputs);
        return { graph, buildMs: performance.now() - started };
    }

    function arrangement(inputs: Inputs, repeat: number) {
        if (!reuse) return build(inputs);
        return (arrangements[repeat] ??= build(inputs));
    }

    function evaluate(dir: string, opName: OpName): string | null {
        const op = ops[opName];
        if (dir !== cachedDir) {
            cachedDir = dir;
            arrangements = [];
        }
        const inputs = parseFixtureInputs(PathBool, readFixture(dir).inputs);

        let result: Path[];
        let elapsed: number;
        try {
            const { graph, buildMs } = arrangement(inputs, 0);
            const started = performance.now();
            result = graph.get(op);
            elapsed = buildMs + (performance.now() - started);
        } catch (e) {
            const err = e as Error;
            return `threw ${err.name}: ${err.message}`;
        }

        if (!Array.isArray(result))
            return `returned ${typeof result}, not an array`;

        const timingFailure = checkComputationTime(elapsed);
        if (timingFailure) return timingFailure;

        let second: Path[];
        try {
            second = arrangement(inputs, 1).graph.get(op);
        } catch (e) {
            const err = e as Error;
            return `threw ${err.name} on the second run but not the first: ${err.message}`;
        }

        if (JSON.stringify(result) !== JSON.stringify(second)) {
            return "not deterministic: two runs on the same input differed";
        }

        const tol = toleranceFor(
            extentOf(inputs.map((i) => i.path)),
            magnitudeOf(result),
        );

        return (
            checkFinite(result) ??
            checkEmptyPaths(result) ??
            checkLoopsClose(result, tol) ??
            checkNoDegenerateSegments(result)
        );
    }

    return {
        evaluate,
        checkLoopsClose,
        checkNoDegenerateSegments,
        toleranceFor,
    };
}
