import { readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import strip from "@rollup/plugin-strip";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";

const production = process.env.NODE_ENV === "production";

// TypeScript's bundler resolution preserves extensionless imports. Node's
// ESM resolver needs an explicit .js specifier in published declarations.
function declarations(declarationDir) {
    return {
        name: "release-declarations",
        generateBundle(_, bundle) {
            for (const asset of Object.values(bundle)) {
                if (asset.type === "asset" && asset.fileName.endsWith(".d.ts"))
                    asset.source = String(asset.source).replace(
                        /((?:from |import\()"\.{1,2}\/[^"]+?)"/g, '$1.js"',
                    );
            }
        },
        async writeBundle(options, bundle) {
            const outputDir = path.dirname(options.file);
            const files = await readdir(declarationDir, { recursive: true });
            for (const file of files) {
                if (!file.endsWith(".d.ts")) continue;
                const name = path.join(declarationDir, file);
                if (!bundle[path.relative(outputDir, name).split(path.sep).join("/")])
                    await unlink(name);
            }
        },
    };
}

function getPlugins(shouldMinify, shouldStrip, declarationDir = "dist/types") {
    return [
        nodeResolve(),
        typescript({ compilerOptions: { declarationDir } }),
        declarations(declarationDir),
        shouldStrip &&
            strip({
                include: "**/*.ts",
                debugger: false,
                functions: ["assert*"],
            }),
        shouldMinify &&
            terser({
                ecma: 2020,
                module: true,
            }),
    ].filter(Boolean);
}

export default [
    {
        input: "src/index.ts",
        output: {
            file: "dist/path-bool.js",
            format: "es",
            sourcemap: true,
        },
        plugins: getPlugins(false, production),
    },
    {
        input: "src/index.core.ts",
        output: {
            file: "dist/path-bool.core.js",
            format: "es",
            sourcemap: true,
        },
        plugins: getPlugins(false, true),
    },
    {
        input: "src/index.ts",
        output: {
            file: "docs/js/path-bool.js",
            format: "es",
            sourcemap: true,
        },
        plugins: getPlugins(false, true, "docs/js/types"),
    },
    {
        input: "src/index.ts",
        output: {
            file: "dist/path-bool.umd.cjs",
            format: "umd",
            sourcemap: true,
            name: "PathBool",
        },
        plugins: getPlugins(production, production),
    },
    {
        input: "src/index.core.ts",
        output: {
            file: "dist/path-bool.core.umd.cjs",
            format: "umd",
            sourcemap: true,
            name: "PathBool",
        },
        plugins: getPlugins(true, true),
    },
];
