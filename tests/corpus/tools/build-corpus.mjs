// Test-only bundles: production assertions are stripped without touching dist/.
import { nodeResolve } from "@rollup/plugin-node-resolve";
import strip from "@rollup/plugin-strip";
import typescript from "@rollup/plugin-typescript";
import { mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { rollup } from "rollup";

export async function buildCorpus() {
    await mkdir(".cache/path-bool/build", { recursive: true });
    for (const mode of ["development", "production"]) {
        const bundle = await rollup({
            input: "tests/corpus/support/corpus-worker.ts",
            external: (id) =>
                id.endsWith(".cjs") ||
                (!id.startsWith(".") &&
                    !id.startsWith("/") &&
                    !id.endsWith(".ts")),
            plugins: [
                nodeResolve(),
                typescript({
                    tsconfig: "tests/tsconfig.json",
                    compilerOptions: {
                        declaration: false,
                        declarationDir: undefined,
                    },
                }),
                mode === "production" &&
                    strip({
                        include: "src/**/*.ts",
                        functions: ["assert*"],
                        debugger: false,
                    }),
            ].filter(Boolean),
        });
        await bundle.write({
            file: `.cache/path-bool/build/${mode}.${process.pid}.tmp.mjs`,
            format: "es",
            paths: {
                [path.resolve("tests/corpus/tools/geometry.cjs")]:
                    "../../../tests/corpus/tools/geometry.cjs",
            },
        });
        await bundle.close();
        await rename(
            `.cache/path-bool/build/${mode}.${process.pid}.tmp.mjs`,
            `.cache/path-bool/build/${mode}.mjs`,
        );
    }
}

if (process.argv[1]?.endsWith("build-corpus.mjs")) await buildCorpus();
