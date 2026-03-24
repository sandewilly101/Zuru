// CJS shim for package-json-from-dist
// Replaces the ESM version which uses import.meta (unsupported in Hermes)
'use strict';

const fs = require('fs');
const path = require('path');

const NM = `${path.sep}node_modules${path.sep}`;
const DIST = `${path.sep}dist${path.sep}`;

const findPackageJson = (from, pathFromSrc = '../package.json') => {
  const f = (typeof from === 'object' || String(from).startsWith('file://'))
    ? require('url').fileURLToPath(from)
    : from;
  const dir = path.dirname(f);
  const nms = dir.lastIndexOf(NM);
  if (nms !== -1) {
    const nm = dir.substring(0, nms + NM.length);
    const pkgDir = dir.substring(nms + NM.length);
    const pkgName = pkgDir.startsWith('@')
      ? pkgDir.split(path.sep, 2).join(path.sep)
      : String(pkgDir.split(path.sep)[0]);
    return path.resolve(nm, pkgName, 'package.json');
  }
  const d = dir.lastIndexOf(DIST);
  if (d !== -1) return path.resolve(dir.substring(0, d), 'package.json');
  return path.resolve(dir, pathFromSrc);
};

const loadPackageJson = (from, pathFromSrc = '../package.json') =>
  JSON.parse(fs.readFileSync(findPackageJson(from, pathFromSrc), 'utf8'));

module.exports = { findPackageJson, loadPackageJson };