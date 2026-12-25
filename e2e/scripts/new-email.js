// Her akış yeni bir kullanıcıyla başlar: benzersiz bir e-posta adresi üretir.
// Adres yalnızca yerel Supabase'e gider; e-posta gönderilmez, Mailpit'te görünür.
/* global output */
output.email = 'e2e-' + Date.now() + '-' + Math.floor(Math.random() * 1000) + '@example.com';
