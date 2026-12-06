// Metro'nun `.sql` dosyalarını (Drizzle migration'ları) kaynak olarak tanıması için (TODO.md T1.4).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('sql');
config.resolver.assetExts.push('wasm'); // expo-sqlite web (wa-sqlite)

// expo-secure-store web'de çalışmaz; web'de localStorage tabanlı bir yedeğe yönlendirilir.
config.resolver.resolveRequest = (context, moduleName, platform) =>
  platform === 'web' && moduleName === 'expo-secure-store'
    ? { type: 'sourceFile', filePath: require.resolve('./web-shims/expo-secure-store.js') }
    : context.resolveRequest(context, moduleName, platform);

// expo-sqlite web, SharedArrayBuffer için sayfanın cross-origin isolated olmasını ister.
// enhanceMiddleware yalnızca Metro'nun isteklerini sarar; HTML'i Expo'nun kendi middleware'i
// daha önce sunduğundan başlıklar dev sunucusunun tüm yanıtlarına eklenir.
// ponytail: global yama; Expo CLI başlık ayarı sunarsa ona geçilir.
const { ServerResponse } = require('http');
const writeHead = ServerResponse.prototype.writeHead;
ServerResponse.prototype.writeHead = function (...args) {
  if (!this.headersSent) {
    this.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    this.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  }
  return writeHead.apply(this, args);
};

module.exports = config;
