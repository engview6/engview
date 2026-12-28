/** Static site for GitHub Pages: no server, served from /<repository>/ */
const production = process.env.NODE_ENV === "production";
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: production ? "/engview" : "",
  env: { NEXT_PUBLIC_BASE: production ? "/engview" : "" },
  agentRules: false,
};
export default nextConfig;
