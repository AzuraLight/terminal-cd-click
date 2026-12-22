import * as vscode from 'vscode';
import {localizedCommandRunning, localizedNotification} from '../i18n';
import {isCommandRunning} from './runningCommands';
import {escapePathForShell} from './shellQuote';

export function sendCdCommandToTerminal(terminal: vscode.Terminal, dirPath: string): void {
  if (isCommandRunning(terminal)) {
    vscode.window.showInformationMessage(localizedCommandRunning());
    return;
  }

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
