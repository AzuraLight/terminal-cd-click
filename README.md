# Terminal CD Click

Click a directory in the terminal to `cd` into it — **free, MIT, no account, no telemetry**.

Terminal CD Click turns directory names in your terminal output into one-click `cd` links. Run `ls`, hover a folder, Ctrl/Cmd-click — that terminal moves there. Relative and bare names resolve against the terminal's real working directory.

![Click a directory to cd into it](media/icon.png)

## Why Terminal CD Click

- **Fills the gap built-in links leave.** VS Code's terminal links *open* a path; they don't *move* you there. This does the `cd`.
- **Resolves what you actually clicked.** Absolute, `./relative`, `../up`, or a bare `src` — all resolved via shell-integration cwd, then workspace root.
- **Single purpose.** One directory, one action. No menus, no config to learn.
- **No telemetry, no account.** Installs and works.

## Features

- **Path detection** — absolute paths, relative paths (`./`, `../`), `~/` and bare directory names in any command's output, including names with spaces or special characters (`design assets`, `[id]`, `C#`).
- **Click-to-cd** — Ctrl/Cmd-click sends `cd <resolved path>` to the terminal you clicked in.
- **Smart resolution** — relative/bare names resolve against the terminal's shell-integration cwd, falling back to the workspace root.
- **Quoting per shell** — the command is written for the terminal's shell: bash, zsh and Git Bash, PowerShell, or cmd (`cd /d`, so it also changes drive).
- **Never types into a running command** — while a command runs, a click shows a message instead of sending `cd` (VS Code 1.93+ with shell integration).
- **Prompt-aware** — shell prompt lines are skipped, so it links output, not your prompt.
- **Optional notification** — turn on a toast when a `cd` runs.

## Getting started

1. Install from the Marketplace (search **Terminal CD Click**) or via VSIX.
2. Open the integrated terminal and run a command that lists directories (e.g. `ls`).
3. Hover a directory name — it becomes an underlined link.
4. Ctrl/Cmd-click it. The terminal runs `cd <that directory>`.

For accurate relative/bare-name resolution, keep [shell integration](https://code.visualstudio.com/docs/terminal/shell-integration) enabled (on by default in recent VS Code).

## Settings

| Setting | Default | What it does |
|---|---|---|
| `terminalCdClick.showNotification` | `false` | Show a notification when a `cd` is executed. |

## How it compares

| | Terminal CD Click | Built-in terminal links | Terminal Here | Terminal Links (fractalbrew) |
|---|---|---|---|---|
| Click a directory → `cd` there | ✅ | — (opens it) | — | — |
| Resolves bare/relative names via cwd | ✅ | partial | — | — |
| New terminal at a file's folder | — | — | ✅ | — |
| Configurable regex link mapping | — | — | — | ✅ |
| Zero configuration | ✅ | ✅ | ✅ | — |
| License | MIT | (built-in) | MIT | MIT |

## Non-goals

To stay a single-purpose tool, this extension deliberately does **not**:

| Not doing | Why |
|---|---|
| Open files on click | VS Code's built-in terminal links already do this; duplicating it dilutes the purpose. |
| A click menu / multiple actions | One directory, one action — `cd`. Keeps the interaction instant. |
| Commands beyond `cd` | `cd` is the gap built-in links leave; the rest is scope creep. |
| Configurable regex link mapping | That is [Terminal Links](https://marketplace.visualstudio.com/items?itemName=fractalbrew.terminal-links)' job. |

## Requirements

- VS Code 1.80+
- Shell integration enabled for best cwd detection (relative/bare names)

## Limitations

- cmd has no shell integration, so relative and bare names resolve against the workspace root, and a running command is not noticed.
- Git Bash paths such as `/c/Users/...` and network paths (`\\server\share`) are not linked.

## Contributing

```bash
git clone https://github.com/AzuraLight/terminal-cd-click
cd terminal-cd-click
npm install
npm run compile
# Press F5 in VS Code to launch the Extension Development Host.
```

Bug reports and PRs welcome at [github.com/AzuraLight/terminal-cd-click/issues](https://github.com/AzuraLight/terminal-cd-click/issues).

## License

[MIT](LICENSE) © Azura
