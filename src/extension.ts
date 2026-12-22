import * as vscode from 'vscode';
import {createDirectoryLinkProvider} from './link/linkProvider';

export function activate(context: vscode.ExtensionContext): void {
  const provider = createDirectoryLinkProvider();
  context.subscriptions.push(
    vscode.window.registerTerminalLinkProvider(provider),
  );
}

export function deactivate(): void {}
