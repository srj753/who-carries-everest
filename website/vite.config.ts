import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";

// Four designs from one code base: VARIANT=map | telegram | mix | doc
const variant = process.env.VARIANT ?? "map";

// React and D3 load from cdnjs as globals in production (see index.html),
// so the bundle only carries our own code.
const globals: Record<string, string> = {
  react: "React",
  "react-dom": "ReactDOM",
  "react-dom/client": "ReactDOM",
  d3: "d3",
};

export default defineConfig(({ command }) => ({
  esbuild: { jsx: "transform", jsxFactory: "React.createElement", jsxFragment: "React.Fragment" },
  define: { __V__: JSON.stringify(variant) },
  resolve: {
    alias: {
      "@theme": path.resolve(__dirname, variant === "doc" ? "src/doc/doc.css" : variant === "deck" ? "src/deck/deck.css" : `src/themes/${variant}.css`),
      "@base": path.resolve(__dirname, variant === "doc" || variant === "deck" ? "src/doc/none.css" : "src/base.css"),
      "@app": path.resolve(__dirname, variant === "doc" ? "src/doc/Doc.tsx" : variant === "deck" ? "src/deck/Deck.tsx" : "src/App.tsx"),
    },
  },
  plugins: command === "build" ? [viteSingleFile()] : [],
  build: {
    target: "es2019",
    outDir: `dist/${variant}`,
    rollupOptions: command === "build"
      ? { external: Object.keys(globals), output: { format: "iife", globals } }
      : {},
  },
}));
