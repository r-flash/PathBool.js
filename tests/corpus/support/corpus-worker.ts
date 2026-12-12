import * as library from "../../../src/index";
import { createOracle as algebraic } from "./algebraic-oracle";
import { readCaseMetadata } from "./corpus";
import { createOracle as raster } from "./raster-oracle";
import { createOracle as structural } from "./structural-oracle";

let previous: string | null = null;
let previousReuse = false;
let previousTier: string | null = null;
let structure: ReturnType<typeof structural>;
let pixels: ReturnType<typeof raster>;
let areas: ReturnType<typeof algebraic>;
let algebraicTimingReported = false;

process.on(
    "message",
    async ({
        dir,
        tier,
        key,
        reuseArrangements = false,
    }: {
        dir: string;
        tier: string;
        key: any;
        reuseArrangements?: boolean;
    }) => {
        try {
            // A completed oracle must not keep entire arrangements alive while
            // another oracle renders partitions of the same large input.
            if (
                dir !== previous ||
                tier !== previousTier ||
                reuseArrangements !== previousReuse
            ) {
                structure = structural(library, reuseArrangements);
                pixels = raster(library, reuseArrangements);
                areas = algebraic(library);
                algebraicTimingReported = false;
                previous = dir;
                previousTier = tier;
                previousReuse = reuseArrangements;
            }
            if (tier === "catalog") {
                process.send!({
                    failure: null,
                    identities: areas.IDENTITIES.map((i) => i.name),
                });
                return;
            }
            const meta = readCaseMetadata(dir);
            if (meta.structuralOnly && tier !== "structural") {
                process.send!({
                    failure: null,
                    kind: "excluded",
                    reason: meta.structuralOnly,
                });
                return;
            }
            let failure: string | null;
            if (tier === "structural") failure = structure.evaluate(dir, key);
            else if (tier === "equivalence")
                failure = pixels.compareWithClean(dir, key);
            else if (tier === "raster")
                failure = await pixels.evaluate(dir, key);
            else if (tier === "algebraic") {
                const data = areas.measure(dir);
                if (key === "measurement") {
                    algebraicTimingReported = true;
                    if (data.error !== null)
                        process.send!({
                            failure: data.error,
                            kind: "exception",
                        });
                    else
                        process.send!({
                            failure: data.timingFailure,
                            kind: data.timingFailure ? "performance" : "pass",
                        });
                    return;
                }
                failure =
                    data.error !== null
                        ? data.error
                        : ((algebraicTimingReported
                              ? null
                              : data.timingFailure) ??
                          areas.IDENTITIES.find((i) => i.name === key)!.check(
                              data.measures,
                          ));
            } else throw new Error(`Unknown tier ${tier}`);
            process.send!({ failure, kind: failure ? "oracle" : "pass" });
        } catch (error) {
            process.send!({
                failure: `${error.name}: ${error.message}`,
                kind: "exception",
            });
        }
    },
);
