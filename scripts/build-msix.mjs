// Builds one .msix per architecture plus a combined .msixbundle using the installed Windows SDK.
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { deflateSync } from 'node:zlib';
import path from 'node:path';

// Usage: node scripts/build-msix.mjs [--arm64]   (x64 is always built)
const archs = process.argv.includes('--arm64') ? ['x64', 'arm64'] : ['x64'];
const root = path.resolve(import.meta.dirname, '..');
const cfg = JSON.parse(readFileSync(path.join(root, 'msix.config.json'), 'utf8'));
const makeappx = path.join(cfg.sdkBin, 'makeappx.exe');
if (!existsSync(makeappx)) throw new Error(`makeappx.exe not found at ${makeappx}`);

const out = path.join(root, 'release', 'msix');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const run = (file, args) => execFileSync(file, args, { stdio: 'inherit', cwd: root });

// Solid-colour placeholder PNG, used when build/appx/<name> does not exist.
function solidPng(width, height) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const pixels = Buffer.alloc(1 + width * 4);
  for (let x = 0; x < width; x++) pixels.set([37, 99, 235, 255], 1 + x * 4);
  const raw = Buffer.concat(Array.from({ length: height }, () => pixels));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const assets = {
  'StoreLogo.png': [50, 50],
  'Square44x44Logo.png': [44, 44],
  'Square150x150Logo.png': [150, 150],
  'Wide310x150Logo.png': [310, 150],
};

const manifest = (arch) => `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
         xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
         xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
         xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
         IgnorableNamespaces="uap rescap">
  <Identity Name="${cfg.identityName}" Publisher="${cfg.publisher}" Version="${cfg.version}" ProcessorArchitecture="${arch}" />
  <Properties>
    <DisplayName>${cfg.displayName}</DisplayName>
    <PublisherDisplayName>${cfg.publisherDisplayName}</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources>
    <Resource Language="en-us" />
  </Resources>
  <Applications>
    <Application Id="OnlineMeetings" Executable="${cfg.executable}" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="${cfg.displayName}" Description="${cfg.displayName}"
                          BackgroundColor="transparent"
                          Square150x150Logo="Assets\\Square150x150Logo.png"
                          Square44x44Logo="Assets\\Square44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="Assets\\Wide310x150Logo.png" />
      </uap:VisualElements>
      <Extensions>
        <uap:Extension Category="windows.protocol">
          <uap:Protocol Name="onlinemeetings">
            <uap:DisplayName>${cfg.displayName}</uap:DisplayName>
          </uap:Protocol>
        </uap:Extension>
        <desktop:Extension Category="windows.startupTask" Executable="${cfg.executable}" EntryPoint="Windows.FullTrustApplication">
          <desktop:StartupTask TaskId="OnlineMeetingsStartup" Enabled="false" DisplayName="${cfg.displayName}" />
        </desktop:Extension>
      </Extensions>
    </Application>
  </Applications>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
`;

const packages = path.join(out, 'packages');
mkdirSync(packages);

for (const arch of archs) {
  console.log(`\n== ${arch}: electron-builder --dir`);
  const unpackedOut = path.join('release', `unpacked-${arch}`);
  run(process.execPath, [
    path.join(root, 'node_modules', 'electron-builder', 'cli.js'),
    '--dir',
    '--win',
    `--${arch}`,
    `-c.directories.output=${unpackedOut}`,
  ]);

  const unpacked = path.join(
    root,
    unpackedOut,
    arch === 'x64' ? 'win-unpacked' : `win-${arch}-unpacked`,
  );
  const stage = path.join(out, `stage-${arch}`);
  cpSync(unpacked, stage, { recursive: true });
  mkdirSync(path.join(stage, 'Assets'));
  for (const [name, [w, h]] of Object.entries(assets)) {
    const custom = path.join(root, 'build', 'appx', name);
    if (existsSync(custom)) copyFileSync(custom, path.join(stage, 'Assets', name));
    else writeFileSync(path.join(stage, 'Assets', name), solidPng(w, h));
  }
  writeFileSync(path.join(stage, 'AppxManifest.xml'), manifest(arch));

  const msix = path.join(packages, `OnlineMeetings_${cfg.version}_${arch}.msix`);
  run(makeappx, ['pack', '/o', '/d', stage, '/p', msix]);
  rmSync(stage, { recursive: true, force: true });
}

const bundle = path.join(out, `OnlineMeetings_${cfg.version}.msixbundle`);
run(makeappx, ['bundle', '/o', '/d', packages, '/p', bundle, '/bv', cfg.version]);
console.log(`\nBundle: ${bundle}`);
