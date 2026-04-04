const nextConfig = {
  // Native / Node-only: must not be bundled by Vite (SSR) or `libsql` fails with
  // ReferenceError: target is not defined inside @neon-rs/load when evaluated in the module runner.
  // isomorphic-dompurify → jsdom → whatwg-url: bundling breaks CJS interop (__cjs_module_runner_transform).
  serverExternalPackages: [
    "libsql",
    "@libsql/client",
    "isomorphic-dompurify",
    "dompurify",
    "jsdom",
    "whatwg-url",
  ],
};

export default nextConfig;
