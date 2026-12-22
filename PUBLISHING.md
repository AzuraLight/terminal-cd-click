# Publishing checklist — Terminal CD Click

Releases are published by GitHub Actions (`.github/workflows/release.yml`) when a version tag is pushed.

## Identity (decided)

- **Marketplace id**: `terminal-cd-click` (immutable after first publish)
- **displayName**: Terminal CD Click
- **Character**: single-purpose — click a directory in terminal output → `cd` there.
  See README "Non-goals". File-opening is intentionally left to VS Code's
  built-in terminal links.

## Prerequisites (do once)

1. **Trusted Publishing policy** — on https://marketplace.visualstudio.com/manage, publisher
   `AzuraLight` → Trusted Publishing: repository `AzuraLight/terminal-cd-click`, workflow `release.yml`.
2. **Open VSX (optional)** — repository secret `OVSX_PAT`. Without it that step is skipped.

## Publish

```bash
git tag v0.2.0 && git push origin v0.2.0
```

The workflow runs the tests on Linux, macOS and Windows, checks that the tag matches `version` in
package.json, creates the GitHub release with the VSIX, then publishes the same VSIX.

## Before each release

- Bump `version` in package.json and package-lock.json
- Add a `## <version>` section to CHANGELOG.md; it becomes the release notes
- Smoke-test in the Extension Development Host (F5): run `ls`, hover a
  directory, Ctrl/Cmd-click → terminal runs `cd <dir>`

## Nice-to-have (not blocking)

- A short animated GIF in README (record the hover→click→cd flow)
- Marketplace categories stay "Other" (no terminal-specific category exists)
