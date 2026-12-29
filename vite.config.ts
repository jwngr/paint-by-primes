import { spawnSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const repository = "https://github.com/jwngr/paint-by-primes";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "license-source-link",
      transformIndexHtml(html, ctx) {
        if (ctx.path !== "/licenses/index.html") return;
        // A published build should keep pointing to its source after the branch is gone.
        const revision =
          spawnSync("git", ["rev-parse", "--verify", "HEAD"], {
            encoding: "utf8",
          }).stdout?.trim() || process.env.GITHUB_SHA;
        if (!revision || !/^[0-9a-f]{40}$/.test(revision)) return html;
        return html.replace(repository, repository + "/tree/" + revision);
      },
    },
  ],
  build: { rolldownOptions: { input: ["index.html", "licenses/index.html"] } },
});
