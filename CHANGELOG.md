# Changelog

## 0.2.0

### Added

- Names with spaces or special characters are linked, at any depth of a path (`design assets`, `[id]`, `C#`)
- `~/` paths and relative Windows paths (`src\lib`), with the `cd` command written for the terminal's shell: PowerShell, cmd (`cd /d`, so it also changes drive) or Git Bash
- A click while a command is running shows a message instead of typing `cd` into it (VS Code 1.93+ with shell integration)

### Fixed

- `cd` goes to the terminal you clicked in, not the active one
- Paths with shell special characters such as `*` and `[ ]` are quoted

## 0.1.0 (2026-05-27)

- Initial release
- Detect absolute paths, relative paths, and bare directory names
- Click-to-cd with cross-platform shell quoting (POSIX and Windows)
- Shell integration cwd detection, with workspace-root fallback
- Shell prompt lines skipped (user@host and trailing prompt symbols)
- Configurable notification on cd
