import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commandLine, detectCo, parseArgs, parseCommands } from '../src/cli';

test('reads nested CLI entries and ignores navigation and malformed lines', () => {
  const commands = parseCommands([
    '\x1b[32mco init\x1b[0m        Set up keys.',
    'co skills link   Link skills.',
    'co sub sync\tRefresh.',
    'co bad;pwd  Ignore.',
    'Functions inside the browser: co browser help',
    'Next: co <command> --help'
  ].join('\r\n'));
  assert.deepEqual(commands, [
    { label: 'co init', description: 'Set up keys.' },
    { label: 'co skills link', description: 'Link skills.' },
    { label: 'co sub sync', description: 'Refresh.' }
  ]);
});

test('missing CLI returns no result and ignores relative PATH entries', async () => {
  assert.equal(await detectCo(['.', '', join(tmpdir(), 'absent-co-directory')]), undefined);
});

test('detects a CLI outside PATH even when its path has spaces',
  { skip: process.platform === 'win32' }, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'co test '));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, 'co');
    await writeFile(file, '#!/bin/sh\n[ "$1" = --version ] && echo "co 1.2.3"\n', { mode: 0o755 });
    assert.deepEqual(await detectCo([dir]), { file, dir, version: '1.2.3' });
  });

test('keeps arguments literal, including empty strings and shell syntax', () => {
  const args = parseArgs(`send --body "hi there" '' '$(id)' ;`);
  assert.deepEqual(args, ['send', '--body', 'hi there', '', '$(id)', ';']);
  assert.equal(commandLine(args), "co send --body 'hi there' '' '$(id)' ';'");
  assert.throws(() => parseArgs('unclosed "'));
  assert.throws(() => parseArgs('one\ntwo'));
});
