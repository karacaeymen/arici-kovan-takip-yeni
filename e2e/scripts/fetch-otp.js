// Yerel Supabase'in deneme posta kutusundan (Mailpit) son giriş kodunu okur.
// Betik telefonda değil, Maestro'yu çalıştıran bilgisayarda koşar; bu yüzden adres localhost'tur.
// Girdi: EMAIL (kodun gönderildiği adres), MAILPIT_URL (varsayılan http://127.0.0.1:54324).
// Çıktı: output.otp (6 haneli kod). Bulunamazsa hata fırlatır; çağıran adım `retry` ile yeniden dener.
// Maestro betikleri aynı JS bağlamında koşturduğu için değişkenler fonksiyonun içinde tutulur.
/* global output, http, json, EMAIL, MAILPIT_URL */
(function fetchOtp() {
  const base =
    typeof MAILPIT_URL !== 'undefined' && MAILPIT_URL ? MAILPIT_URL : 'http://127.0.0.1:54324';
  const query = encodeURIComponent('to:"' + EMAIL + '"');
  const search = http.get(base + '/api/v1/search?query=' + query + '&limit=1');
  if (!search.ok) throw new Error('Mailpit aranamadı (' + search.status + '): ' + base);

  const messages = json(search.body).messages || [];
  if (messages.length === 0) throw new Error("Mailpit'te " + EMAIL + ' için e-posta yok');

  const message = http.get(base + '/api/v1/message/' + messages[0].ID);
  if (!message.ok) throw new Error('Mailpit e-postası okunamadı (' + message.status + ')');

  const body = json(message.body);
  // Şablon (supabase/templates/login-code.html) yalnızca HTML'dir; etiketler atılınca kod tek kalır.
  const text = body.Text || String(body.HTML || '').replace(/<[^>]*>/g, ' ');
  const match = text.match(/\b(\d{6})\b/);
  if (!match) throw new Error('E-postada 6 haneli kod bulunamadı');
  output.otp = match[1];
})();
