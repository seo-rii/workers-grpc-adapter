'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const { assertPinnedNpm, pinnedNpmMismatch } = require('../scripts/npm-pin.cjs');

const root = path.resolve(__dirname, '..');
const pin = JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).packageManager;

test('FIXTURES the repository pins an exact npm version', () => {
    assert.match(pin, /^npm@\d+\.\d+\.\d+$/);
    assert.equal(pinnedNpmMismatch(pin, pin.slice('npm@'.length)), undefined);
});

test('FIXTURES an npm of the pinned major version is accepted, with or without a newline', () => {
    assert.doesNotThrow(() => assertPinnedNpm('npm@11.4.1', '11.4.1\n'));
    assert.doesNotThrow(() => assertPinnedNpm('npm@11.4.1', '11.9.0'));
});

test('FIXTURES another npm major version fails with the pin and the fix before any install', () => {
    for (const actual of ['10.9.9\n', '12.0.0', '', 'not-a-version']) {
        assert.throws(() => assertPinnedNpm('npm@11.4.1', actual), error => {
            assert.match(error.message, /needs npm 11\.x/);
            assert.match(error.message, /npm install --global npm@11\.4\.1/);
            return true;
        });
    }
    assert.match(pinnedNpmMismatch('npm@11.4.1', '10.9.9'), /runs npm 10\.9\.9/);
});

test('FIXTURES a missing or inexact pin is reported instead of skipping the check', () => {
    for (const value of [undefined, 'npm@11', 'pnpm@11.4.1', 'npm@^11.4.1']) {
        assert.match(pinnedNpmMismatch(value, '11.4.1'), /must pin an exact npm version/);
    }
});

test('FIXTURES install-fixtures stops at the version check under a mismatched npm', () => {
    // A stub npm that reports another major version; nothing else may run.
    const bin = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'wga-npm-pin-'));
    const log = path.join(bin, 'calls.log');
    fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\necho "$@" >> "${log}"\nif [ "$1" = "--version" ]; then echo 10.9.9; exit 0; fi\nexit 97\n`, { mode: 0o755 });
    try {
        const result = cp.spawnSync(process.execPath, ['scripts/install-fixtures.cjs'], {
            cwd: root, encoding: 'utf8', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
        });
        assert.notEqual(result.status, 0);
        assert.match(result.stderr, /needs npm 11\.x .*runs npm 10\.9\.9/s);
        assert.deepEqual(fs.readFileSync(log, 'utf8').trim().split('\n'), ['--version']);
    } finally { fs.rmSync(bin, { recursive: true, force: true }); }
});
