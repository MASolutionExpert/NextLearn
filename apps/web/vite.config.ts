import path from "path";

import { reactRouter } from "@react-router/dev/vite";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { defineConfig, loadEnv } from "vite";
import { cjsInterop } from "vite-plugin-cjs-interop";
import { VitePWA } from "vite-plugin-pwa";
import { viteStaticCopy } from "vite-plugin-static-copy";
import svgr from "vite-plugin-svgr";
import tsconfigPaths from "vite-tsconfig-paths";



export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [
      svgr(),
      cjsInterop({
        dependencies: ["react-use"],
      }),
      reactRouter(),
      // React Router removes the temporary server output during SPA generation. Only copy browser assets.
      !isSsrBuild &&
        viteStaticCopy({
          targets: [
            {
              src: "app/assets/svgs/app-signet.svg",
              dest: "",
            },
            {
              src: "app/locales/en/translation.json",
              dest: "locales/en",
            },
            {
              src: "app/locales/pl/translation.json",
              dest: "locales/pl",
            },
            ...(process.env.NODE_ENV === "production"
              ? [
                  { src: "app/assets/svgs/app-logo.svg", dest: "app/assets/svgs" },
                  { src: "app/assets/svgs/app-email-logo.svg", dest: "app/assets/svgs" },
                  {
                    src: "app/assets/svgs/app-email-border-circle.svg",
                    dest: "app/assets/svgs",
                  },
                ]
              : []),
          ],
        }),
      tsconfigPaths(),
      sentryVitePlugin({
        org: env.SENTRY_ORG,
        project: env.SENTRY_PROJECT,
        authToken: env.SENTRY_AUTH_TOKEN,
        sourcemaps: {
          assets: "./build/client/**",
        },
        telemetry: false,
      }),
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: "auto",
        includeAssets: ["app-signet.svg"],
        manifest: false,
        devOptions: {
          enabled: true,
          type: "module",
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/.*\.(?:png|jpg|jpeg|svg|webp|woff2?)$/,
              handler: "CacheFirst",
              options: {
                cacheName: "assets-cache",
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
      }),
    ],
    ssr: {
      noExternal: ["posthog-js", "posthog-js/react", "react-easy-crop"],
    },
    // https://github.com/remix-run/remix/issues/10156
    server: {
      warmup: {
        clientFiles: ["./app/**/*.tsx"],
      },
      proxy: {
        "/api": {
          target: "http://localhost:3000",
          changeOrigin: true,
          ws: true,
        },
      },
    },
    resolve: {
      alias: {
        "~/": path.resolve(__dirname, "./app"),
      },
    },
    build: {
      outDir: "build",
      sourcemap: process.env.BUILD_SOURCEMAPS !== "false",
      rollupOptions: {
        external: ["fsevents"],
        output: {
          manualChunks: (id) => {
            // Keep each dictionary below the existing Workbox precache limit.
            const locale = id.match(/\/app\/locales\/([a-z]+)\/translation\.json$/);
            if (locale) return "locale-" + locale[1];
            if (id.includes("/node_modules/react-router/")) {
              return "router";
            }
          },
        },
      },
      commonjsOptions: {
        transformMixedEsModules: true,
        include: [/node_modules\/posthog-js/, /node_modules\/posthog-js\/react/, /node_modules/],
      },
    },
    optimizeDeps: {
      include: ["react-router", "crypto-js", "posthog-js", "posthog-js/react"],
      exclude: ["fsevents"],
    },
  };
});
