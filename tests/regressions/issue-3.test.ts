/*
 * SPDX-FileCopyrightText: 2026 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, test } from "@jest/globals";

import * as PathBool from "../../src/index";
import type { Path } from "../../src/primitives/Path";
import { createOracle } from "../corpus/support/structural-oracle";
import { signedArea } from "../support/area";
import { serializePaths } from "../support/serialize-paths";
import {
    issue3CubicAndRetracedLine,
    issue3PanelWithCuts,
    issue3RetracedTriangle,
} from "./fixtures/reported-issues/issue-3";

const structural = createOracle(PathBool);

describe("issue #3 exclusion regressions", () => {
    const variants = [
        PathBool.FillRule.NonZero,
        PathBool.FillRule.EvenOdd,
    ].flatMap((fillRule) =>
        [false, true].map((swapped) => ({ fillRule, swapped })),
    );

    function exclude(
        a: Path,
        b: Path,
        fillRule: PathBool.FillRule,
        swapped: boolean,
    ) {
        const paths = swapped ? [b, a] : [a, b];
        return new PathBool.PathBoolean(
            paths.map((path) => ({ path, fillRule })),
        ).get(PathBool.PathBooleanOperation.Exclusion);
    }

    // A cycle may contain forward and backward half-edges. Preserve each
    // segment's direction when collapsing it (artwork-corpus.html#minor).
    test.each(variants)(
        "retraced triangle stays closed (fill rule $fillRule, swapped $swapped)",
        ({ fillRule, swapped }) => {
            const { a, b } = issue3RetracedTriangle;
            const result = exclude(a, b, fillRule, swapped);
            expect(structural.checkLoopsClose(result, 1e-6)).toBeNull();
            // The first two edges cancel; the remaining four bound a triangle.
            // B retraces a separate line and contributes no filled region.
            expect(serializePaths(result)).toBe(serializePaths([a.slice(2)]));
        },
    );

    test.each(variants)(
        "cubic path survives exclusion of a retraced line (fill rule $fillRule, swapped $swapped)",
        ({ fillRule, swapped }) => {
            const { a, b } = issue3CubicAndRetracedLine;
            const result = exclude(a, b, fillRule, swapped);
            expect(structural.checkLoopsClose(result, 1e-6)).toBeNull();
            // Splitting and rejoining can round cubic controls even when the
            // filled region is unchanged. Require the same command structure
            // and bound coordinate differences by the arithmetic scale.
            const tokens = (paths: Path[]) =>
                serializePaths(paths).match(/[A-Za-z]|-?\d+(?:\.\d+)?/g)!;
            const actual = tokens(result),
                expected = tokens([a]);
            expect(actual).toHaveLength(expected.length);
            for (let i = 0; i < expected.length; i++) {
                const x = Number(actual[i]),
                    y = Number(expected[i]);
                if (Number.isNaN(y)) expect(actual[i]).toBe(expected[i]);
                else
                    expect(Math.abs(x - y)).toBeLessThanOrEqual(
                        64 *
                            Number.EPSILON *
                            Math.max(Math.abs(x), Math.abs(y)),
                    );
            }
        },
    );
});

test("issue #3: panel difference retains the notch and slot", () => {
    const result = new PathBool.PathBoolean(
        issue3PanelWithCuts.map((path) => ({
            path,
            fillRule: PathBool.FillRule.NonZero,
        })),
    ).get(PathBool.PathBooleanOperation.Difference);

    expect(structural.checkLoopsClose(result, 1e-6)).toBeNull();
    const commands = result.flatMap((path) => [
        ...PathBool.pathToCommands(path, 1e-6),
    ]);
    expect(commands.filter(([type]) => type === "M")).toHaveLength(2);
    expect(commands.every(([type]) => type === "M" || type === "L")).toBe(true);

    const area = result.reduce(
        (sum, path) => sum + signedArea(path, [0, 0]),
        0,
    );
    expect(Math.abs(area)).toBeCloseTo(
        182.6 * 152.05 - 6.35 * 6 - 3.175 * 6,
        8,
    );
});
