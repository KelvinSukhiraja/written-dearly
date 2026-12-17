/**
 * Which deployment is running: the first 7 characters of the commit Vercel
 * built from, so it can be matched to `git log`. "local" during development.
 */
export function buildLabel() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  return sha ? `Build ${sha}` : "Local build";
}
