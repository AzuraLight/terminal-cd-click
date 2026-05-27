import * as vscode from 'vscode';
import * as os from 'os';
import {localizedNotification} from './i18n';

export function sendCdCommandToTerminal(dirPath: string): void {
  const terminal = vscode.window.activeTerminal;
  if (!terminal) {
    return;
  }

  const escaped = escapePathForShell(dirPath);
  terminal.sendText(`cd ${escaped}`);
  showNotificationIfEnabled(dirPath);
}

function escapePathForShell(filePath: string): string {
  return os.platform() === 'win32' ?
    escapeForWindowsShell(filePath) :
    escapeForPosixShell(filePath);
}

function escapeForPosixShell(filePath: string): string {
  if (/[\s\\'"$`!#&|;(){}]/.test(filePath)) {
    return `'${filePath.replace(/'/g, '\'\\\'\'')}'`;
  }
  return filePath;
}

function escapeForWindowsShell(filePath: string): string {
  if (/[\s&|<>^()"]/.test(filePath)) {
    return `"${filePath.replace(/"/g, '""')}"`;
  }
  return filePath;
}

function showNotificationIfEnabled(dirPath: string): void {
  const config = vscode.workspace.getConfiguration('terminalCdClick');
  if (config.get<boolean>('showNotification')) {
    vscode.window.showInformationMessage(localizedNotification(dirPath));
  }
}
