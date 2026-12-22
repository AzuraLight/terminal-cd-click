import * as vscode from 'vscode';
import {trackRunningCommands} from './cd/runningCommands';
import {createDirectoryLinkProvider} from './link/linkProvider';

export function activate(context: vscode.ExtensionContext): void {
  const provider = createDirectoryLinkProvider();
  context.subscriptions.push(
    vscode.window.registerTerminalLinkProvider(provider),
    ...trackRunningCommands(),
  );
}

export function deactivate(): void {}
