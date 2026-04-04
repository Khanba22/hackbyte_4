export const tsConfigTemplate = JSON.stringify({
  compilerOptions: {
    target: "ES2020",
    module: "commonjs",
    outDir: "./dist",
    rootDir: "./",
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    forceConsistentCasingInFileNames: true,
    resolveJsonModule: true,
    sourceMap: true,
    declaration: true,
    moduleResolution: "node",
    typeRoots: ["./node_modules/@types", "./src/types"],
    lib: ["ES2020", "DOM"],
    baseUrl: ".",
    paths: {
      "@/*": ["src/*"],
    },
  },
  include: ["index.ts", "src/**/*"],
  exclude: ["node_modules", "dist", "**/*.test.*"],
});
