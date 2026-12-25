# Uçtan uca testler (Maestro)

TODO.md T7.1. Her kritik kullanıcı yolu `flows/` altında ayrı bir dosyadır; ortak adımlar
`subflows/`, Maestro'nun bilgisayarda koşturduğu küçük betikler `scripts/` altındadır.

| Akış | Ne doğrular |
|---|---|
| `flows/login.yaml` | E-postayla kod istenir; yanlış kod hata gösterir; doğru kod oturumu açar ve yeni kullanıcı ilk açılışa gider |
| `flows/onboarding.yaml` | İşletme adı → ilk arılık → bildirim ("Şimdi değil"); sekmeler açılır, arılık listededir, yeniden açılışta ilk açılış sorulmaz |
| `flows/add-hive.yaml` | İlk arılığa iki kovan eklenir; sayı "1 kovan", "2 kovan" olur, kovan listesinde adlarıyla görünürler |
| `flows/inspection-session.yaml` | İki kovanlı arılıkta toplu denetim: 1. kovan kaydedilir, 2. atlanır; özet "1 denetlendi · 1 atlandı · 0 bakılmadı" der, "Denetimi bitir" arılığa döner |

Takvim (T4.7) ve paywall (T6.3) akışları o ekranlar yapılınca eklenecek.

Her akış uygulamayı sıfır durumla açar ve **yeni bir kullanıcıyla** başlar
(`e2e-<zaman>@example.com`). Akışlar birbirine bağlı değildir; tek başına ya da hep birlikte
koşturulabilir. Ekranlar Türkçe metinleriyle (`src/i18n/tr.json`) ve erişilebilirlik etiketleriyle
bulunur; metin değişirse akış da güncellenir.

## Neye karşı koşar

Yalnızca **yerel Supabase**'e. Giriş kodu e-postayla geldiği için akışlar kodu yerel Supabase'in
deneme posta kutusundan (Mailpit, `http://127.0.0.1:54324`) okur (`scripts/fetch-otp.js`). dev ya da
prod projesine karşı çalışmaz; gerçek e-posta gönderilmez, gerçek kullanıcı verisine dokunulmaz.

## Kurulum (bir kez)

1. Maestro CLI: <https://docs.maestro.dev/getting-started/installing-maestro>
   (Windows'ta yalnızca Android koşar; iOS için Mac ve Xcode simülatörü gerekir.) Java 17+ ister.
2. Docker Desktop açıkken yerel Supabase: `npm run db:start`. Çıktıdaki "API URL" ve "anon key"
   değerlerini not et.
3. `.env.local`'ı yerel Supabase'e çevir (dev değerlerini bir kenara kaydet):
   - Android emülatörü: `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321`
     (emülatörde `10.0.2.2` bilgisayarın kendisidir)
   - iOS simülatörü: `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`
   - İkisinde de `EXPO_PUBLIC_SUPABASE_ANON_KEY=<yerel anon key>`
4. Geliştirme sürümünü emülatöre/simülatöre kur: `npx expo run:android` ya da `npx expo run:ios`
   (zaten kuruluysa yeniden kurmak gerekmez). Sonra Metro'yu aç: `npm start`.

## Çalıştırma

Geliştirme sürümü (expo-dev-client) Metro'dan yüklendiği için `DEV_SERVER_URL` verilir; akış her
açılışta uygulamayı bu adrese bağlar.

```bash
# Android emülatörü — bütün akışlar
maestro test e2e/flows -e DEV_SERVER_URL=http://10.0.2.2:8081

# Tek akış
maestro test e2e/flows/login.yaml -e DEV_SERVER_URL=http://10.0.2.2:8081

# iOS simülatörü (Mac)
maestro test e2e/flows -e DEV_SERVER_URL=http://127.0.0.1:8081
```

JS paketi içinde olan bir sürümle (ör. yerel Supabase'e göre derlenmiş `preview`) koşturmak için
`DEV_SERVER_URL` verilmez, uygulama kimliği değiştirilir:

```bash
maestro test e2e/flows -e APP_ID=com.aricikovantakip.app.preview
```

Değişkenler (hepsi isteğe bağlı):

| Değişken | Varsayılan | Ne işe yarar |
|---|---|---|
| `APP_ID` | `com.aricikovantakip.app.dev` | Test edilen uygulamanın kimliği (`app.config.ts`) |
| `APP_SCHEME` | `aricikovantakip-dev` | Geliştirme sürümünü Metro'ya bağlayan bağlantının şeması |
| `DEV_SERVER_URL` | boş | Metro adresi; boşsa uygulama paketli sayılır |
| `MAILPIT_URL` | `http://127.0.0.1:54324` | Kodun okunduğu deneme posta kutusu (bilgisayardan erişilir) |

## Sorun çıkarsa

- **"E-postayla giriş" hiç görünmüyor:** Metro açık mı, `DEV_SERVER_URL` doğru mu? Geliştirme menüsü
  tanıtımı farklı bir düğmeyle çıkıyorsa elle bir kez kapat.
- **Kod ekranından ilerlemiyor / "Mailpit'te ... için e-posta yok":** `http://127.0.0.1:54324`'ü
  tarayıcıda aç; e-posta gelmediyse uygulama dev projesine bağlı kalmıştır (`.env.local` ve Metro'yu
  `npm start -- --clear` ile yeniden başlat).
- **Bir akış adımda takıldı:** `maestro test ... --debug-output ../maestro-debug` ekran görüntüsü
  ve görünüm ağacını repo dışındaki klasöre bırakır. `maestro studio` ile ekrandaki öğeler canlı
  incelenir.

Bitince `.env.local`'ı dev değerlerine geri döndürmeyi unutma.
