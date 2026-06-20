import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // The home directory has an unrelated package-lock.json; pin the tracing root
  // to this project so Next doesn't infer the wrong workspace root.
  outputFileTracingRoot: projectRoot,
  // Mongoose pulls in optional native deps it never uses in this app; keep it
  // server-only so the bundler doesn't try to trace them into the client build.
  serverExternalPackages: ["mongoose"],
};

export default nextConfig;
