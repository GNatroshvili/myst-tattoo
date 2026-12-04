/**
 * How pm2 runs the site on the server (the VPS). deploy/deploy.sh starts these
 * two apps from each new release; see DEPLOY.md, "Another host: automatic
 * deploys".
 *
 * Paths are taken from where this file is, so each release runs its own copy
 * of the code. Settings and photos are kept outside the releases, in the
 * deploy folder's "shared" folder, so every deploy finds them.
 */
const path = require("node:path");

/** The release this file belongs to: ~/myst-live/releases/<time>-<commit> */
const release = path.resolve(__dirname, "..");
/** ~/myst-live/shared, unless deploy.sh says otherwise */
const shared = process.env.MYST_SHARED_DIR || path.resolve(release, "../../shared");

module.exports = {
  apps: [
    {
      name: "myst-api",
      cwd: path.join(release, "backend"),
      script: "src/server.js",
      // uploaded photos: outside the release, so a deploy never touches them
      env: { UPLOAD_DIR: path.join(shared, "uploads") },
      kill_timeout: 5000,
    },
    {
      name: "myst-web",
      cwd: path.join(release, "frontend"),
      script: "node_modules/next/dist/bin/next",
      // only nginx on the same machine talks to the site
      args: "start -H 127.0.0.1 -p 3000",
      kill_timeout: 5000,
    },
  ],
};
