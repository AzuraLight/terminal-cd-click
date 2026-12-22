import * as vscode from 'vscode';
import {localizedNotification} from '../i18n';
import {escapePathForShell} from './shellQuote';

export function sendCdCommandToTerminal(terminal: vscode.Terminal, dirPath: string): void {
  const escaped = escapePathForShell(dirPath);
  terminal.sendText(`cd ${escaped}`);
  showNotificationIfEnabled(dirPath);
}

function showNotificationIfEnabled(dirPath: string): void {
  const config = vscode.workspace.getConfiguration('terminalCdClick');
  if (config.get<boolean>('showNotification')) {
    vscode.window.showInformationMessage(localizedNotification(dirPath));
  }
}
