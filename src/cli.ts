import { access } from "node:fs/promises";
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';
import { promisify, stripVTControlCharacters } from 'node:util';

const execute = promisify(execFile);

export function parseCommands(output: string) {
  return stripVTControlCharacters(output).split(/\r?\n/).flatMap(line => {
    const [label, description] = line.trim().split(/\s{2,}|\t/, 2);
    return /^co( [\w-]+)+$/.test(label) ? [{ label, description }] : [];
  });
}

// Parse literal arguments without shell expansion, preserving Windows paths.
export function parseArgs(input: string): string[] {
  if (/[\r\n\0]/.test(input)) throw Error('Enter one line of arguments.');
  const args: string[] = [];
  let quote = '', word = '', started = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (!quote && /\s/.test(c)) {
      if (started) args.push(word);
      word = '';
      started = false;
      continue;
    }
    started = true;
    if (c === quote) quote = '';
    else if (!quote && (c === '"' || c === "'")) quote = c;
    else if (c === '\\' && input[i+1] === '"') word += input[++i];
    else word += c;
  }
  if (quote) throw Error('Close the quoted argument.');
  if (started) args.push(word);
  return args;
}

export function commandLine(args: string[]) {
  return ['co', ...args.map(arg => {
    if (/^[\w./:@%+=,-]+$/.test(arg)) return arg;
    const escaped = process.platform === 'win32' ? "''" : "'\\''";
    return "'" + arg.replaceAll("'", escaped) + "'";
  })].join(' ');
}

export async function readCo(file: string, args: string[], cwd?: string) {
  const { stdout, stderr } = await execute(file, args, {
    cwd, timeout: 15000, maxBuffer: 4 * 1024 * 1024, windowsHide: true,
    env: { ...process.env, NO_COLOR: '1' }
  });
  return stripVTControlCharacters(stdout || stderr).trimEnd();
}

export function searchDirs() {
  const home = homedir();
  const paths = (process.env.PATH ?? '').split(delimiter);
  paths.push(join(home, '.local', 'bin'), join(home, '.cargo', 'bin'));
  if (process.platform !== 'win32') paths.push('/opt/homebrew/bin', '/usr/local/bin');
  return paths;
}

export async function detectCo(paths = searchDirs()) {
  const executable = process.platform === 'win32' ? 'co.exe' : 'co';
  for (const dir of new Set(paths.filter(isAbsolute))) {
    const file = join(dir, executable);
    try {
      await access(file);
      const version = await readCo(file, ['--version']);
      return { file, dir, version: version.split(/\r?\n/)[0].replace(/^co\s+/i, '') };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT' && code !== 'ENOTDIR') throw error;
    }
  }
}
