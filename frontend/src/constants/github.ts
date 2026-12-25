export const GITHUB_REPO_URL = "https://github.com/Bhaski47/QuillPocket";
export const GITHUB_PROFILE_URL = "https://github.com/Bhaski47";
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;

// Verified via GitHub API on 2026-12-25: no published releases or discussions yet.
export const HAS_PUBLISHED_RELEASES = false;

export const APP_VERSION = process.env.appVersion || "0.1.0";

function buildNewIssueUrl(title: string, body: string): string {
  const params = new URLSearchParams({ title, body });
  return `${GITHUB_ISSUES_URL}/new?${params.toString()}`;
}

export const GITHUB_LINKS = {
  repo: GITHUB_REPO_URL,
  profile: GITHUB_PROFILE_URL,
  issues: GITHUB_ISSUES_URL,
  releases: GITHUB_RELEASES_URL,
  bugReport: buildNewIssueUrl(
    "[Bug] ",
    [
      "## Describe the bug",
      "",
      "## Steps to reproduce",
      "",
      "## Expected behavior",
      "",
      "## Actual behavior",
      "",
      "## Device and browser",
      "",
      "## Additional information",
    ].join("\n")
  ),
  featureRequest: buildNewIssueUrl(
    "[Feature Request] ",
    [
      "## What would you like to see?",
      "",
      "## What problem would this solve?",
      "",
      "## How should it work?",
      "",
      "## Additional information",
    ].join("\n")
  ),
  feedback: buildNewIssueUrl(
    "[Feedback] ",
    [
      "## Your feedback",
      "",
      "## Additional context",
    ].join("\n")
  ),
} as const;
