const nextConfig = {
  // Native / Node-only: must not be bundled by Vite (SSR) or `libsql` fails with
  // ReferenceError: target is not defined inside @neon-rs/load when evaluated in the module runner.
  serverExternalPackages: ["libsql", "@libsql/client"],
};

export default nextConfig;
