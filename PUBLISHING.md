# Publishing checklist — Terminal CD Click

The package builds cleanly (`npm run package` → `terminal-cd-click-0.1.0.vsix`).
What's left requires accounts/credentials that only a human can set up.

## Identity (decided)

- **Marketplace id**: `terminal-cd-click` (immutable after first publish)
- **displayName**: Terminal CD Click
- **Character**: single-purpose — click a directory in terminal output → `cd` there.
  See README "Non-goals". File-opening is intentionally left to VS Code's
  built-in terminal links.

## Prerequisites (do once)

1. **Azure DevOps account + Publisher**
   - Create a publisher at https://marketplace.visualstudio.com/manage
   - The publisher id must match `"publisher": "AzuraLight"` in package.json.
2. **Personal Access Token (PAT)**
   - Azure DevOps → User settings → Personal Access Tokens
   - Scope: **Marketplace → Manage**, all organizations.
3. **GitHub repo** at <https://github.com/AzuraLight/terminal-cd-click>
   (referenced by repository/bugs/homepage). Create it before publishing.

## Publish

```bash
npm run compile          # type-check + emit out/
npx vsce login codnut    # paste the PAT once
npx vsce publish         # or: npx vsce publish patch|minor|major
```

To publish the prebuilt artifact instead:

```bash
npx vsce publish --packagePath terminal-cd-click-0.1.0.vsix
```

## Before each release

- Bump `version` in package.json (or let `vsce publish <segment>` do it)
- Add a dated entry to CHANGELOG.md
- Smoke-test in the Extension Development Host (F5): run `ls`, hover a
  directory, Ctrl/Cmd-click → terminal runs `cd <dir>`

## Nice-to-have (not blocking)

- A short animated GIF in README (record the hover→click→cd flow)
- Marketplace categories stay "Other" (no terminal-specific category exists)
