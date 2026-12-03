/** @type {import("ts-jest").JestConfigWithTsJest} **/
export default {
    testEnvironment: "node",
    transform: {
        "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tests/tsconfig.json" }],
    },
    roots: ["<rootDir>/tests/"],
    testMatch: ["**/*.test.ts"],
};
