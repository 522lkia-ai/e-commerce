import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Served from "/" locally; the production build is deployed under /ecommerce-pos/react/.
  base: command === "build" ? "/ecommerce-pos/react/" : "/",
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 3001 },
  build: {
    rolldownOptions: {
      // "use no memo" is read by the React Compiler (babel, per file) before bundling; Rolldown then only sees a
      // leftover directive it cannot keep and warns. The opt-out has already been applied, so drop just that warning.
      onLog(level, log, handler) {
        if (log.code === "MODULE_LEVEL_DIRECTIVE" && log.message.includes('"use no memo"')) return;
        handler(level, log);
      },
      output: {
        // Long-lived vendor libraries in their own chunks, so app updates don't invalidate them.
        codeSplitting: {
          groups: [
            { name: "vendor-react", test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|react-redux|@reduxjs|@tanstack)[\\/]/ },
            { name: "vendor-charts", test: /node_modules[\\/](chart\.js|@kurkle)[\\/]/ },
            { name: "vendor-map", test: /node_modules[\\/](d3-[a-z]+|topojson-client|world-atlas)[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [react(), tailwindcss(), babel({ presets: [reactCompilerPreset()] })],
}));
