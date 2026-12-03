/*
 * SPDX-FileCopyrightText: 2026 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { pathToPathData } from "../../src/index";
import type { Path } from "../../src/primitives/Path";
import { reversePathSegment } from "../../src/primitives/PathSegment";

function reversePath(path: Path): Path {
    return [...path].reverse().map((seg) => reversePathSegment(seg));
}

function rotatePath(path: Path, startIndex: number): Path {
    if (path.length === 0) return path;
    return path.slice(startIndex).concat(path.slice(0, startIndex));
}

function canonicalizePath(path: Path): string {
    if (path.length === 0) return "";
    const variants: string[] = [];
    for (let i = 0; i < path.length; i++) {
        variants.push(pathToPathData(rotatePath(path, i), 1e-6));
        variants.push(pathToPathData(reversePath(rotatePath(path, i)), 1e-6));
    }
    variants.sort();
    return variants[0];
}

export function serializePaths(paths: Path[]): string {
    return paths.map(canonicalizePath).sort().join("|");
}
