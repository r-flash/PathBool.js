/*
 * SPDX-FileCopyrightText: 2026 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
// Fixtures store SVG path strings and fill-rule names. Each evaluator
// supplies its library build when converting those inputs to segments.
import * as cheerio from "cheerio";
import { globSync } from "glob";
import * as fs from "node:fs";
import * as path from "node:path";

export const CORPUS_ROOT =
    process.env.PATH_BOOL_CORPUS_ROOT ?? "tests/corpus/fixtures/generated";

const COMPUTATION_BUDGET_MS = 5000;

// Timed corpus runs also report slow geometry computations that finish before
// the worker deadline. Rendering and comparison are outside this measurement.
export function checkComputationTime(elapsedMs: number): string | null {
    if (
        process.env.PATH_BOOL_UNTIMED !== "1" &&
        elapsedMs > COMPUTATION_BUDGET_MS
    ) {
        return `took ${(elapsedMs / 1000).toFixed(1)}s, over the ${COMPUTATION_BUDGET_MS / 1000}s budget`;
    }
    return null;
}

export const OP_NAMES = [
    "union",
    "difference",
    "intersection",
    "exclusion",
    "division",
    "fracture",
] as const;

export type OpName = (typeof OP_NAMES)[number];

export type FillRuleName = "nonzero" | "evenodd";

export type CorpusCase = {
    id: string;
    category: string;
    name: string;
    dir: string;
};

export function discoverCases(root: string = CORPUS_ROOT): CorpusCase[] {
    return globSync(`${root}/*/*/original.svg`)
        .map((file) => {
            const dir = path.dirname(file);
            const name = path.basename(dir);
            const category = path.basename(path.dirname(dir));
            return { id: `${category}/${name}`, category, name, dir };
        })
        .sort((a, b) => a.id.localeCompare(b.id));
}

export type FixtureInput = {
    d: string;
    fillRule: FillRuleName;
};

export function corpusOperations(
    PathBool: typeof import("../../../src/index"),
): Record<OpName, number> {
    return {
        union: PathBool.PathBooleanOperation.Union,
        difference: PathBool.PathBooleanOperation.Difference,
        intersection: PathBool.PathBooleanOperation.Intersection,
        exclusion: PathBool.PathBooleanOperation.Exclusion,
        division: PathBool.PathBooleanOperation.Division,
        fracture: PathBool.PathBooleanOperation.Fracture,
    };
}

export function parseFixtureInputs(
    PathBool: typeof import("../../../src/index"),
    inputs: FixtureInput[],
) {
    const fillRules = {
        nonzero: PathBool.FillRule.NonZero,
        evenodd: PathBool.FillRule.EvenOdd,
    };

    return inputs.map(({ d, fillRule }) => ({
        path: PathBool.pathFromPathData(d),
        fillRule: fillRules[fillRule],
    }));
}

export type Fixture = {
    code: string;
    inputs: FixtureInput[];
};

export function readFixture(dir: string): Fixture {
    const code = fs.readFileSync(path.join(dir, "original.svg"), "utf-8");
    const $ = cheerio.load(code, { xml: true });

    const inputs = [$("#a"), $("#b")].map(($el) => ({
        d: $el.attr("d")!,
        fillRule: (($el.css("fill-rule") as FillRuleName) ??
            "nonzero") as FillRuleName,
    }));

    const oracle = path.join(dir, "oracle.svg");
    return {
        code: fs.existsSync(oracle) ? fs.readFileSync(oracle, "utf-8") : code,
        inputs,
    };
}

/*
 Known-bad cases, keyed by `<category>/<name>` then operation name, with a
 reason. Each suite keeps its own list, because they disagree about what
 counts as a failure: the structural oracle runs with the dev asserts on and
 stops at the first thrown invariant, while the raster oracle runs the production
 code path and judges the pixels that come out of it.
*/
export type ExpectedFailures = Record<string, Record<string, string>>;

export function loadExpectedFailures(file: string): ExpectedFailures {
    return fs.existsSync(file)
        ? (JSON.parse(fs.readFileSync(file, "utf-8")) as ExpectedFailures)
        : {};
}

/*
 Reconciles what happened against the list. A listed case that starts passing
 is an error too — that is what stops the list from rotting, since fixing a bug
 then tells you exactly which entries to delete.
*/
export function assertOutcome(
    expected: ExpectedFailures,
    file: string,
    id: string,
    opName: string,
    failure: string | null,
): void {
    const reason = expected[id]?.[opName];

    if (reason === undefined) {
        if (failure !== null) throw new Error(failure);
        return;
    }

    if (failure === null) {
        throw new Error(
            `${id} ${opName} is listed in ${file} (${reason}) but now passes. ` +
                `Remove the entry.`,
        );
    }
}

export function readCaseMetadata(dir: string): Record<string, any> {
    const file = path.join(dir, "case.json");
    return fs.existsSync(file)
        ? JSON.parse(fs.readFileSync(file, "utf-8"))
        : {};
}
