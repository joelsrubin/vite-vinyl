import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
const discogsProxy = {
  target: "https://api.discogs.com",
  changeOrigin: true,
  rewrite: (path: string) => path.replace(/^\/discogs/, ""),
  configure: (proxy: {
    on: (
      event: string,
      handler: (proxyReq: {
        setHeader: (name: string, value: string) => void;
      }) => void,
    ) => void;
  }) => {
    proxy.on("proxyReq", (proxyReq) => {
      proxyReq.setHeader(
        "User-Agent",
        "VinylCatalogue/1.0 +http://localhost:3000",
      );
    });
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/discogs": {
        ...discogsProxy,
        configure: (proxy) =>
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.setHeader(
              "User-Agent",
              "VinylCatalogue/1.0 +http://localhost:3000",
            );
          }),
      },
    },
  },
  preview: {
    proxy: {
      "/discogs": {
        ...discogsProxy,
        configure: (proxy) =>
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.setHeader(
              "User-Agent",
              "VinylCatalogue/1.0 +http://localhost:3000",
            );
          }),
      },
    },
  },
});
