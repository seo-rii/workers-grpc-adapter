'use strict';
// The fixture lockfiles are written by the npm pinned in package.json's
// packageManager. An npm with another major version resolves them differently
// (npm 10 does not reproduce the fixture's scoped auth override) and fails in
// `npm ci` with an unrelated-looking "Missing ..." error, so check first.
function pinnedNpmMismatch(packageManager, actualVersion) {
    const pin = /^npm@(\d+)\.\d+\.\d+$/.exec(String(packageManager));
    if (!pin) return `package.json packageManager must pin an exact npm version, found ${JSON.stringify(packageManager)}.`;
    const actual = /^(\d+)\.\d+\.\d+/.exec(String(actualVersion).trim());
    if (actual && actual[1] === pin[1]) return undefined;
    return `fixtures:install needs npm ${pin[1]}.x (package.json pins ${packageManager}), but this shell runs npm `
        + `${String(actualVersion).trim() || 'of an unknown version'}. Its lockfile resolution differs and "npm ci" fails on the `
        + `fixtures. Install the pinned version first, for example: npm install --global ${packageManager}`;
}
function assertPinnedNpm(packageManager, actualVersion) {
    const mismatch = pinnedNpmMismatch(packageManager, actualVersion);
    if (mismatch) throw new Error(mismatch);
}
module.exports = { assertPinnedNpm, pinnedNpmMismatch };
