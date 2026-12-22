import * as vscode from 'vscode';
import {localizedCommandRunning, localizedNotification} from '../i18n';
import {buildCdCommand} from './cdCommand';
import {isCommandRunning} from './runningCommands';
import {detectShell} from './terminalShell';

export function sendCdCommandToTerminal(terminal: vscode.Terminal, dirPath: string): void {
  if (isCommandRunning(terminal)) {
    vscode.window.showInformationMessage(localizedCommandRunning());
    return;
  }

  terminal.sendText(buildCdCommand(dirPath, detectShell(terminal)));
  showNotificationIfEnabled(dirPath);
}

function showNotificationIfEnabled(dirPath: string): void {
  const config = vscode.workspace.getConfiguration('terminalCdClick');
  if (config.get<boolean>('showNotification')) {
    vscode.window.showInformationMessage(localizedNotification(dirPath));
  }
}
