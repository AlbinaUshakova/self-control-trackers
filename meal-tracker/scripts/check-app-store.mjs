import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const read = (name) => readFileSync(name, 'utf8');
const info = JSON.parse(read('app-store/app-info.json'));
const pkg = JSON.parse(read('package.json'));
assert.equal(info.version, pkg.version, 'App Store and npm versions differ');
const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
assert.ok(pbx.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${info.bundleId};`));
assert.ok(pbx.includes(`MARKETING_VERSION = ${info.version};`));
assert.ok(pbx.includes(`CURRENT_PROJECT_VERSION = ${info.build};`));
assert.ok(pbx.includes('PrivacyInfo.xcprivacy in Resources'));
assert.ok(pbx.includes('EatLogNativePlugin.swift in Sources'));
assert.ok(existsSync('ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme'));
const plist = read('ios/App/App/Info.plist');
assert.ok(!/NSMicrophoneUsageDescription|NSSpeechRecognitionUsageDescription|NSAppTransportSecurity/.test(plist));
assert.ok(plist.includes('ITSAppUsesNonExemptEncryption'));
const privacy = read('ios/App/App/PrivacyInfo.xcprivacy');
assert.ok(privacy.includes('NSPrivacyAccessedAPICategoryUserDefaults') && privacy.includes('CA92.1'));
const config = read('capacitor.config.ts');
assert.ok(!/\burl\s*:|localhost|192\.168\./.test(config), 'Native build must use bundled assets');
for (const lang of ['en-US', 'ru-RU']) {
  for (const [field, limit] of Object.entries({ name: 30, subtitle: 30, description: 4000, promotional_text: 170 })) {
    const value = read(`app-store/metadata/${lang}/${field}.txt`).trim();
    assert.ok(value.length > 0 && [...value].length <= limit, `${lang}/${field} exceeds ${limit}`);
  }
  assert.ok(Buffer.byteLength(read(`app-store/metadata/${lang}/keywords.txt`).trim()) <= 100, `${lang} keywords exceed 100 UTF-8 bytes`);
}
for (const file of ['privacy.html', 'support.html', 'licenses.html']) assert.equal(read(file), read(`public/${file}`), `${file} copies differ`);
// PNG header: an opaque RGB/grayscale/palette image has no alpha channel or tRNS chunk.
const icon = readFileSync('app-store/EatLog-Icon-1024.png');
assert.equal(icon.subarray(1, 4).toString(), 'PNG');
assert.equal(icon.readUInt32BE(16), 1024); assert.equal(icon.readUInt32BE(20), 1024);
assert.ok(![4, 6].includes(icon[25]), 'Store icon must not have alpha');
let cursor = 8;
while (cursor + 12 <= icon.length) {
  assert.notEqual(icon.subarray(cursor + 4, cursor + 8).toString(), 'tRNS', 'Store icon must be opaque');
  cursor += 12 + icon.readUInt32BE(cursor);
}
assert.deepEqual(icon, readFileSync('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));
if (process.platform === 'darwin') {
  for (const file of ['ios/App/App/Info.plist', 'ios/App/App/PrivacyInfo.xcprivacy', 'ios/App/App.xcodeproj/project.pbxproj']) execFileSync('plutil', ['-lint', resolve(file)]);
}
console.log('App Store source checks passed (signing, runtime QA and App Store validation are separate).');
