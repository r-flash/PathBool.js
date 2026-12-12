import { expect, test } from "@jest/globals";

import { commandsFromPathData, pathFromPathData } from "../../src/path-data";

test.each(["16.E501", "-1e309"])(
    "rejects overflowing SVG number %s at its source position",
    (literal) => {
        const prefix = "M0 0 C1 2 ";
        const data = prefix + literal + " 3 4 5";
        const message = `Invalid path data. Expected a finite number at index ${prefix.length}.`;
        expect(() => [...commandsFromPathData(data)]).toThrow(message);
        expect(() => pathFromPathData(data)).toThrow(message);
    },
);

test("accepts finite SVG numbers at the limits of double precision", () => {
    expect(pathFromPathData("M0 0 L1.7976931348623157E308 -5e-324")).toEqual([
        ["L", [0, 0], [Number.MAX_VALUE, -Number.MIN_VALUE]],
    ]);
});
