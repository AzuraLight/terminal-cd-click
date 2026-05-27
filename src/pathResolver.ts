import * as vscode from 'vscode';
import * as path from 'path';
import {checkIsDirectory} from './fileSystem';

export function resolveToDirectoryPath(
  candidate: string,
  cwd: string | null,
): string | null {
  return resolveAbsoluteDirectory(candidate) ??
    resolveRelativeFromCwd(candidate, cwd) ??
    resolveRelativeFromWorkspace(candidate, cwd);
}

function resolveAbsoluteDirectory(candidate: string): string | null {
  if (!path.isAbsolute(candidate)) {
    return null;
  }
  return checkIsDirectory(candidate) ? candidate : null;
}

function resolveRelativeFromCwd(
  candidate: string,
  cwd: string | null,
): string | null {
  if (!cwd || path.isAbsolute(candidate)) {
    return null;
  }
  const resolved = path.resolve(cwd, candidate);
  return checkIsDirectory(resolved) ? resolved : null;
}

function resolveRelativeFromWorkspace(
  candidate: string,
  cwd: string | null,
): string | null {
  if (path.isAbsolute(candidate)) {
    return null;
  }
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return null;
  }
  const workspacePath = folders[0].uri.fsPath;
  // cwd 기준 해석이 이미 같은 경로를 stat 했다면 중복 호출을 건너뛴다.
  if (cwd && path.resolve(cwd) === path.resolve(workspacePath)) {
    return null;
  }
  const resolved = path.resolve(workspacePath, candidate);
  return checkIsDirectory(resolved) ? resolved : null;
}
