-- Referans içerik: nektar akışları (TODO.md T4.2).
-- ÜRETİLMİŞ DOSYA, elle düzenlenmez: kaynak docs/icerik/*.csv, üretim
-- `node scripts/generate-reference-seeds.mjs`. `data` alanlarının şeması ve doğrulaması
-- src/domain/reference/*.ts'tedir (src/domain/reference/seed.test.ts).
--
-- Tekrar çalıştırılabilir: tablo manifestte yoksa eklenir, seed'de olmayan kodlar silinir, yeni
-- satırlar eklenir, değişen satırlar güncellenir. Sürüm (reference_tables.version) değişiklik
-- olan her deyimde bir artar; hiçbir şey değişmezse artmaz.

insert into public.reference_tables (name)
values ('nectar_flows')
on conflict (name) do nothing;

delete from public.reference_items
 where table_name = 'nectar_flows'
   and code not in (
     'ayicegi_trakya', 'ayicegi_guney_marmara', 'kolza_trakya', 'kestane_guney_marmara',
     'kestane_karadeniz', 'kestane_ege_akdeniz', 'ihlamur', 'akasya', 'puren', 'deve_dikeni',
     'adacayi', 'kekik', 'narenciye_portakal', 'limon', 'okaliptus', 'cam_salgi', 'pamuk',
     'anason', 'hayit', 'kir_yoncasi', 'kir_cicekleri', 'taflan', 'orman_gulu', 'ballibaba_beyaz',
     'geven', 'nane'
   );

insert into public.reference_items as i (table_name, code, sort_order, data)
values
  ('nectar_flows', 'ayicegi_trakya', 1, '{
    "name": "Ayçiçeği",
    "scientificName": "Helianthus annuus",
    "resourceType": "nectar",
    "profileCodes": ["trakya"],
    "provinces": [],
    "startMonth": 7,
    "endMonth": 7,
    "importance": "high",
    "honeyType": "ayçiçeği balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'ayicegi_guney_marmara', 2, '{
    "name": "Ayçiçeği",
    "scientificName": "Helianthus annuus",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["İstanbul", "Çanakkale", "Bursa", "Balıkesir", "Yalova"],
    "startMonth": 7,
    "endMonth": 7,
    "importance": null,
    "honeyType": "ayçiçeği balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'kolza_trakya', 3, '{
    "name": "Kolza",
    "scientificName": "Brassica napus",
    "resourceType": "nectar",
    "profileCodes": ["trakya"],
    "provinces": [],
    "startMonth": null,
    "endMonth": null,
    "importance": null,
    "honeyType": "kolza balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'kestane_guney_marmara', 4, '{
    "name": "Kestane",
    "scientificName": "Castanea sativa",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["İstanbul", "Çanakkale", "Bursa", "Balıkesir", "Yalova"],
    "startMonth": 6,
    "endMonth": 7,
    "importance": "high",
    "honeyType": "kestane balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'kestane_karadeniz', 5, '{
    "name": "Kestane",
    "scientificName": "Castanea sativa",
    "resourceType": "nectar",
    "profileCodes": ["karadeniz_bati", "karadeniz_dogu"],
    "provinces": [],
    "startMonth": 6,
    "endMonth": 7,
    "importance": "high",
    "honeyType": "kestane balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'kestane_ege_akdeniz', 6, '{
    "name": "Kestane",
    "scientificName": "Castanea sativa",
    "resourceType": "nectar",
    "profileCodes": ["ege", "akdeniz"],
    "provinces": [],
    "startMonth": 6,
    "endMonth": 7,
    "importance": null,
    "honeyType": "kestane balı",
    "sources": ["SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('nectar_flows', 'ihlamur', 7, '{
    "name": "Ihlamur",
    "scientificName": "Tilia spp.",
    "resourceType": "nectar",
    "profileCodes": ["trakya"],
    "provinces": ["Sakarya", "Çanakkale", "Zonguldak", "İzmir", "Hatay"],
    "startMonth": 6,
    "endMonth": 7,
    "importance": "high",
    "honeyType": "ıhlamur balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'akasya', 8, '{
    "name": "Akasya",
    "scientificName": "Robinia pseudoacacia",
    "resourceType": "nectar",
    "profileCodes": ["marmara", "trakya", "karadeniz_bati", "karadeniz_dogu"],
    "provinces": [],
    "startMonth": null,
    "endMonth": null,
    "importance": "high",
    "honeyType": "akasya balı",
    "sources": ["AU-CAPAR"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('nectar_flows', 'puren', 9, '{
    "name": "Püren",
    "scientificName": null,
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["İstanbul", "Giresun", "Trabzon", "Rize", "Antalya"],
    "startMonth": 8,
    "endMonth": 10,
    "importance": null,
    "honeyType": "püren balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'deve_dikeni', 10, '{
    "name": "Deve dikeni",
    "scientificName": null,
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Edirne", "İstanbul", "Bolu", "Samsun", "Giresun", "Kars", "Zonguldak", "Kastamonu", "Trabzon", "Rize", "Eskişehir", "Sivas", "Erzurum", "Ağrı", "Muğla", "Isparta", "Niğde"],
    "startMonth": 6,
    "endMonth": 10,
    "importance": "high",
    "honeyType": null,
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'adacayi', 11, '{
    "name": "Adaçayı",
    "scientificName": "Salvia spp.",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Kırklareli", "Kocaeli", "Zonguldak", "Sinop", "Ordu", "Trabzon", "Erzurum", "Kars", "Hatay"],
    "startMonth": null,
    "endMonth": null,
    "importance": null,
    "honeyType": "adaçayı balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'kekik', 12, '{
    "name": "Kekik",
    "scientificName": null,
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Ankara", "Çankırı", "Kastamonu", "Bolu", "Amasya", "Trabzon", "Kütahya"],
    "startMonth": 5,
    "endMonth": 8,
    "importance": null,
    "honeyType": "kekik balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'narenciye_portakal', 13, '{
    "name": "Portakal (narenciye)",
    "scientificName": "Citrus sinensis",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Antalya", "Mersin", "Adana", "Hatay"],
    "startMonth": 4,
    "endMonth": 4,
    "importance": "high",
    "honeyType": "narenciye (portakal) balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'limon', 14, '{
    "name": "Limon",
    "scientificName": "Citrus limon",
    "resourceType": "nectar",
    "profileCodes": ["akdeniz"],
    "provinces": [],
    "startMonth": null,
    "endMonth": null,
    "importance": null,
    "honeyType": "limon balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'okaliptus', 15, '{
    "name": "Okaliptüs",
    "scientificName": "Eucalyptus spp.",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Mersin", "Adana", "İstanbul", "İzmir", "Antalya", "Hatay"],
    "startMonth": 4,
    "endMonth": 5,
    "importance": "high",
    "honeyType": "okaliptüs balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'cam_salgi', 16, '{
    "name": "Çam (çam pamuklu biti salgısı)",
    "scientificName": "Pinus spp.",
    "resourceType": "honeydew",
    "profileCodes": [],
    "provinces": ["Muğla", "Aydın", "İzmir", "Denizli", "Balıkesir", "Antalya", "İstanbul"],
    "startMonth": 8,
    "endMonth": 11,
    "importance": "high",
    "honeyType": "çam balı",
    "sources": ["SIRALI", "AU-CAPAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'pamuk', 17, '{
    "name": "Pamuk",
    "scientificName": "Gossypium spp.",
    "resourceType": "nectar",
    "profileCodes": ["ege", "akdeniz", "guneydogu_anadolu"],
    "provinces": [],
    "startMonth": 7,
    "endMonth": 8,
    "importance": null,
    "honeyType": "pamuk balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'anason', 18, '{
    "name": "Anason",
    "scientificName": "Pimpinella anisum",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Burdur", "Denizli", "Antalya"],
    "startMonth": 7,
    "endMonth": 8,
    "importance": null,
    "honeyType": null,
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'hayit', 19, '{
    "name": "Hayıt",
    "scientificName": "Vitex agnus-castus",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Adana"],
    "startMonth": null,
    "endMonth": null,
    "importance": null,
    "honeyType": "hayıt balı",
    "sources": ["SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('nectar_flows', 'kir_yoncasi', 20, '{
    "name": "Kır yoncası",
    "scientificName": null,
    "resourceType": "nectar",
    "profileCodes": ["ic_anadolu"],
    "provinces": [],
    "startMonth": 4,
    "endMonth": 8,
    "importance": "high",
    "honeyType": null,
    "sources": ["SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('nectar_flows', 'kir_cicekleri', 21, '{
    "name": "Kır çiçekleri (karışık)",
    "scientificName": null,
    "resourceType": "nectar",
    "profileCodes": ["ic_anadolu", "dogu_anadolu"],
    "provinces": [],
    "startMonth": null,
    "endMonth": null,
    "importance": "high",
    "honeyType": null,
    "sources": ["AU-CAPAR"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('nectar_flows', 'taflan', 22, '{
    "name": "Taflan (karayemiş)",
    "scientificName": "Prunus laurocerasus",
    "resourceType": "pollen",
    "profileCodes": ["karadeniz_bati", "karadeniz_dogu"],
    "provinces": [],
    "startMonth": 3,
    "endMonth": 3,
    "importance": "high",
    "honeyType": null,
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'orman_gulu', 23, '{
    "name": "Orman gülü",
    "scientificName": "Rhododendron spp.",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Kocaeli", "Bolu", "Kastamonu", "Zonguldak", "Ordu", "Giresun", "Trabzon", "Rize"],
    "startMonth": 5,
    "endMonth": 6,
    "importance": null,
    "honeyType": "deli bal (zehirli)",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'ballibaba_beyaz', 24, '{
    "name": "Beyaz ballıbaba",
    "scientificName": "Lamium album",
    "resourceType": "pollen",
    "profileCodes": [],
    "provinces": ["Giresun", "Gümüşhane", "Bayburt", "Kars", "Kayseri", "Erzurum", "Bitlis", "Ağrı", "Mersin", "Hakkâri"],
    "startMonth": 5,
    "endMonth": 8,
    "importance": null,
    "honeyType": null,
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('nectar_flows', 'geven', 25, '{
    "name": "Geven",
    "scientificName": "Astragalus spp.",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Van", "Hakkâri", "Şanlıurfa", "Diyarbakır"],
    "startMonth": null,
    "endMonth": 6,
    "importance": null,
    "honeyType": "geven balı",
    "sources": ["SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('nectar_flows', 'nane', 26, '{
    "name": "Nane",
    "scientificName": "Mentha spp.",
    "resourceType": "nectar",
    "profileCodes": [],
    "provinces": ["Zonguldak", "Sinop", "Amasya", "Tokat", "Gümüşhane", "Rize", "Ağrı", "Kars"],
    "startMonth": null,
    "endMonth": null,
    "importance": null,
    "honeyType": "nane balı",
    "sources": ["SIRALI"],
    "reviewStatus": "verified"
  }'::jsonb)
on conflict (table_name, code) do update
   set sort_order = excluded.sort_order, data = excluded.data
 where i.sort_order is distinct from excluded.sort_order
    or i.data is distinct from excluded.data;
