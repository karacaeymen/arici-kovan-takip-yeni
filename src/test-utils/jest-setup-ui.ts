// UI testleri için ortak hazırlık (jest.config.js → ui projesi → setupFiles).
// İkon setleri yazı tipi dosyası yükler; testte yerine `icon-<ad>` kimlikli boş bir görünüm konur.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = ({ name }: { name: string }) => createElement(View, { testID: `icon-${name}` });
  return { __esModule: true, default: Icon };
});

// Süs animasyonları (tasarım v5) testte oynamasın: "hareketi azalt" açık sayılır, öğeler son
// hâliyle çizilir. Hareketin kendisi `Motion` testlerinde ayrıca denenir.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { AccessibilityInfo } = require('react-native') as typeof import('react-native');
AccessibilityInfo.isReduceMotionEnabled = () => Promise.resolve(true);
