/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { vec2 } from "gl-matrix";

import { createVector, Vector } from "./Vector";

export type AbsolutePathCommand =
    | ["M", Vector]
    | ["L", Vector]
    | ["C", Vector, Vector, Vector]
    | ["S", Vector, Vector]
    | ["Q", Vector, Vector]
    | ["T", Vector]
    | ["A", number, number, number, boolean, boolean, Vector]
    | ["Z"]
    | ["z"];

type RelativePathCommand =
    | ["H", number]
    | ["V", number]
    | ["m", number, number]
    | ["l", number, number]
    | ["h", number]
    | ["v", number]
    | ["c", number, number, number, number, number, number]
    | ["s", number, number, number, number]
    | ["q", number, number, number, number]
    | ["t", number, number]
    | ["a", number, number, number, boolean, boolean, number, number];

export type PathCommand = AbsolutePathCommand | RelativePathCommand;

export function* toAbsoluteCommands(
    commands: Iterable<PathCommand>,
): Iterable<AbsolutePathCommand> {
    let lastPoint: Vector = [0, 0];
    const delta = createVector();
    function relativePoint(x: number, y: number): Vector {
        const point = createVector();
        vec2.set(delta, x, y);
        vec2.add(point, lastPoint, delta);
        return point;
    }
    let firstPoint = lastPoint;

    for (const cmd of commands) {
        switch (cmd[0]) {
            case "M":
                yield cmd;
                lastPoint = firstPoint = cmd[1];
                break;
            case "L":
                yield cmd;
                lastPoint = cmd[1];
                break;
            case "C":
                yield cmd;
                lastPoint = cmd[3];
                break;
            case "S":
                yield cmd;
                lastPoint = cmd[2];
                break;
            case "Q":
                yield cmd;
                lastPoint = cmd[2];
                break;
            case "T":
                yield cmd;
                lastPoint = cmd[1];
                break;
            case "A":
                yield cmd;
                lastPoint = cmd[6];
                break;
            case "Z":
            case "z":
                lastPoint = firstPoint;
                yield ["Z"];
                break;
            case "H":
                lastPoint = [cmd[1], lastPoint[1]];
                yield ["L", lastPoint];
                break;
            case "V":
                lastPoint = [lastPoint[0], cmd[1]];
                yield ["L", lastPoint];
                break;
            case "m":
                lastPoint = firstPoint = relativePoint(cmd[1], cmd[2]);
                yield ["M", lastPoint];
                break;
            case "l":
                lastPoint = relativePoint(cmd[1], cmd[2]);
                yield ["L", lastPoint];
                break;
            case "h":
                lastPoint = [lastPoint[0] + cmd[1], lastPoint[1]];
                yield ["L", lastPoint];
                break;
            case "v":
                lastPoint = [lastPoint[0], lastPoint[1] + cmd[1]];
                yield ["L", lastPoint];
                break;
            case "c":
                yield [
                    "C",
                    relativePoint(cmd[1], cmd[2]),
                    relativePoint(cmd[3], cmd[4]),
                    (lastPoint = relativePoint(cmd[5], cmd[6])),
                ];
                break;
            case "s":
                yield [
                    "S",
                    relativePoint(cmd[1], cmd[2]),
                    (lastPoint = relativePoint(cmd[3], cmd[4])),
                ];
                break;
            case "q":
                yield [
                    "Q",
                    relativePoint(cmd[1], cmd[2]),
                    (lastPoint = relativePoint(cmd[3], cmd[4])),
                ];
                break;
            case "t":
                yield ["T", (lastPoint = relativePoint(cmd[1], cmd[2]))];
                break;
            case "a":
                yield [
                    "A",
                    cmd[1],
                    cmd[2],
                    cmd[3],
                    cmd[4],
                    cmd[5],
                    (lastPoint = relativePoint(cmd[6], cmd[7])),
                ];
                break;
        }
    }
}
