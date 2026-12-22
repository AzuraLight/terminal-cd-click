import * as assert from 'assert';
import * as vscode from 'vscode';
import {trackRunningCommands} from '../../src/cd/runningCommands';
import {createDirectoryLinkProvider, DirectoryLink} from '../../src/link/linkProvider';
import {createTree} from './tree';

const provider = createDirectoryLinkProvider();
trackRunningCommands();

/**
 * Creates a directory tree and returns its root the way VS Code writes it. A VS Code Uri lowers
 * the drive letter on Windows, so expected paths have to do the same.
 *
 * @param directories - The directories to create, relative to the root.
 * @returns The root of the tree.
 */
export function createWorkspaceTree(directories: string[]): string {
  return vscode.Uri.file(createTree(directories)).fsPath;
}

export async function waitUntil(what: () => string, done: () => boolean): Promise<void> {
  const deadline = Date.now() + 10000;
  while (!done()) {
    assert.ok(Date.now() < deadline, `시간 초과: ${what()}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

export function currentCwd(terminal: vscode.Terminal): string | undefined {
  return terminal.shellIntegration?.cwd?.fsPath;
}

export async function waitForCwd(terminal: vscode.Terminal, expected: string): Promise<void> {
  await waitUntil(
    () => `cwd가 ${expected}여야 하는데 ${currentCwd(terminal)} (셸 ${terminal.state.shell})`,
    () => currentCwd(terminal) === expected,
  );
}

/**
 * Opens a terminal and waits until it reports its working directory. On macOS it always runs
 * zsh, the default shell: with bash 3.2, VS Code receives a non-ASCII directory garbled.
 *
 * @param cwd - The directory to open the terminal in.
 * @returns The opened terminal.
 */
export async function openTerminal(cwd: string): Promise<vscode.Terminal> {
  const shellPath = process.platform === 'darwin' ? '/bin/zsh' : undefined;
  const terminal = vscode.window.createTerminal({cwd, shellPath});
  await activateTerminal(terminal);
  await waitForCwd(terminal, cwd);
  return terminal;
}

export async function activateTerminal(terminal: vscode.Terminal): Promise<void> {
  terminal.show();
  await waitUntil(() => '터미널 활성화', () => vscode.window.activeTerminal === terminal);
}

async function provideLinks(
  terminal: vscode.Terminal, line: string,
): Promise<DirectoryLink[]> {
  const token = new vscode.CancellationTokenSource().token;
  return await provider.provideTerminalLinks({terminal, line}, token) ?? [];
}

export async function linksOf(
  terminal: vscode.Terminal, line: string,
): Promise<Array<{text: string; dirPath: string}>> {
  const links = await provideLinks(terminal, line);
  return links.map((link) => ({
    text: line.slice(link.startIndex, link.startIndex + link.length),
    dirPath: link.dirPath,
  }));
}

export async function clickLink(
  terminal: vscode.Terminal, line: string, text: string,
): Promise<void> {
  const link = (await provideLinks(terminal, line))
    .find((l) => line.slice(l.startIndex, l.startIndex + l.length) === text);
  assert.ok(link, `링크가 없음: ${text}`);
  await provider.handleTerminalLink(link);
}

export async function clickDirectory(
  terminal: vscode.Terminal, dirPath: string,
): Promise<void> {
  const link = Object.assign(new vscode.TerminalLink(0, 1), {dirPath, terminal});
  await provider.handleTerminalLink(link);
}
