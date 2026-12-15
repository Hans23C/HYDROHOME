import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const sourceResDir = path.join(projectRoot, 'android-resources', 'app', 'src', 'main', 'res');
const targetMainDir = path.join(projectRoot, 'android', 'app', 'src', 'main');
const targetResDir = path.join(targetMainDir, 'res');
const manifestPath = path.join(targetMainDir, 'AndroidManifest.xml');

if (!fs.existsSync(targetMainDir)) {
  console.error(
    'No se encontró la carpeta android/app/src/main. Ejecuta primero "npx cap add android" y vuelve a correr este script.'
  );
  process.exit(1);
}

// 1. Copiar strings.xml, ic_launcher_background.xml, adaptive XMLs, mipmap-* y drawable-* (ic_stat_hydrohome.png)
fs.cpSync(sourceResDir, targetResDir, { recursive: true, force: true });

// Eliminar ic_launcher_background.png si Capacitor creó un bitmap blanco que opaque el color #0F172A
for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  const legacyBgPng = path.join(targetResDir, `mipmap-${density}`, 'ic_launcher_background.png');
  if (fs.existsSync(legacyBgPng)) {
    fs.unlinkSync(legacyBgPng);
  }
}

// 2. Actualizar AndroidManifest.xml (labels HYDROHOME + permisos POST_NOTIFICATIONS y VIBRATE)
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  manifest = manifest.replace(/android:label="[^"]*"/g, (match, offset) => {
    const before = manifest.slice(Math.max(0, offset - 120), offset);
    if (before.includes('<activity')) {
      return 'android:label="@string/title_activity_main"';
    }
    if (before.includes('<application')) {
      return 'android:label="@string/app_name"';
    }
    return match;
  });

  // Asegurar atributos críticos de estabilidad y tráfico local HTTP (ESP32) en <application>
  const requiredAppAttrs = [
    ['android:usesCleartextTraffic', 'android:usesCleartextTraffic="true"'],
    ['android:networkSecurityConfig', 'android:networkSecurityConfig="@xml/network_security_config"'],
    ['android:hardwareAccelerated', 'android:hardwareAccelerated="true"'],
    ['android:largeHeap', 'android:largeHeap="true"'],
  ];
  for (const [attrName, attrTag] of requiredAppAttrs) {
    if (!manifest.includes(attrName)) {
      manifest = manifest.replace('<application', `<application\n        ${attrTag}`);
    }
  }

  const requiredPermissions = [
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.VIBRATE',
  ];

  const missingPermissions = requiredPermissions.filter(
    (perm) => !manifest.includes(perm)
  );

  if (missingPermissions.length > 0) {
    const permTags = missingPermissions
      .map((perm) => `    <uses-permission android:name="${perm}" />`)
      .join('\n');

    if (manifest.includes('<uses-permission android:name="android.permission.INTERNET" />')) {
      manifest = manifest.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        `<uses-permission android:name="android.permission.INTERNET" />\n${permTags}`
      );
    } else {
      manifest = manifest.replace(
        '</manifest>',
        `${permTags}\n</manifest>`
      );
    }
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

console.log(
  '✓ Recursos nativos de HYDROHOME (strings.xml, mipmap-*, ic_stat_hydrohome.png y permisos en AndroidManifest.xml) aplicados en android/.'
);
