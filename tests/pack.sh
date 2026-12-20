#!/usr/bin/env bash
set -euo pipefail
tsc="$PWD/packages/gerstner/node_modules/.bin/tsc"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
for p in gerstner debug; do
  (cd packages/"$p" && pnpm pack --pack-destination "$out" >/dev/null)
done
cd "$out"
echo '{"private":true}' >package.json
npm install --offline --ignore-scripts --no-audit --no-fund ./*.tgz
node --input-type=module <<'JS'
import {readFileSync,statSync} from 'node:fs'
for(const name of ['gerstner','@gerstner/debug']){
 const dir='node_modules/'+name+'/'
 const pkg=JSON.parse(readFileSync(dir+'package.json'))
 for (const [path,entry] of Object.entries(pkg.exports)){
   for(const v of Object.values(entry))statSync(dir+v)
   const id=name+path.slice(1)
   if(entry.default.endsWith('.mjs'))await import(id)
   else statSync(new URL(import.meta.resolve(id)))
   console.log('OK',id)
 }
}
JS
cat >consumer.mts <<'TS'
import {buildSnapshot} from 'gerstner/stride/snapshot'
import * as meta from 'gerstner/stride/debugManifest'
import {initGerstnerDebug} from '@gerstner/debug'
import {readMetrics} from '@gerstner/debug/observer'
export {buildSnapshot, meta, initGerstnerDebug, readMetrics}
TS
"$tsc" --strict --noEmit --module nodenext --target es2022 consumer.mts
echo 'OK strict TypeScript consumer'
node_modules/.bin/gerstner --help
du -b ./*.tgz
