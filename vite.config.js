import { defineConfig, loadEnv } from "vite";

// see https://vite.dev/config/#using-environment-variables-in-config
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the
  // `VITE_` prefix.
  const env = loadEnv(mode, process.cwd(), "");

  return {
    base: env.BASE_URL ?? "./",
    build: {
      minify: "oxc",
    },
  };
});
