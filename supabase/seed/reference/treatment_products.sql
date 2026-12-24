-- Referans içerik: arı ilaçları (tavsiye değildir) (TODO.md T4.2).
-- ÜRETİLMİŞ DOSYA, elle düzenlenmez: kaynak docs/icerik/*.csv, üretim
-- `node scripts/generate-reference-seeds.mjs`. `data` alanlarının şeması ve doğrulaması
-- src/domain/reference/*.ts'tedir (src/domain/reference/seed.test.ts).
--
-- Tekrar çalıştırılabilir: tablo manifestte yoksa eklenir, seed'de olmayan kodlar silinir, yeni
-- satırlar eklenir, değişen satırlar güncellenir. Sürüm (reference_tables.version) değişiklik
-- olan her deyimde bir artar; hiçbir şey değişmezse artmaz.

insert into public.reference_tables (name)
values ('treatment_products')
on conflict (name) do nothing;

delete from public.reference_items
 where table_name = 'treatment_products'
   and code not in (
     'bayvarol', 'beeraz', 'beevarflu', 'checkmite', 'fumbee', 'polyvar_yellow', 'varodur',
     'rulamit_va', 'rulamit', 'vamitrat_va', 'varroset'
   );

insert into public.reference_items as i (table_name, code, sort_order, data)
values
  ('treatment_products', 'bayvarol', 1, '{
    "name": "Bayvarol 3,6 mg",
    "activeIngredient": "flumetrin 3,6 mg/şerit",
    "licenseHolder": "Elanco Hayvan Sağlığı Ltd. Şti.",
    "licenseNumber": "5/496",
    "licenseDate": "1995-11-23",
    "applicationMethod": "kovan içi şerit",
    "doseText": "7-8 dolu çerçeveli genç/küçük koloniye 2 şerit; büyük koloniye 4 şerit",
    "treatmentDays": {"min": 28, "max": 42},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": 0,
    "withdrawalNote": "Bal için arınma gerekmez. Tedaviden sonraki ilkbahara kadar insan tüketimi için başka arı ürünü üretilmez; şerit sofralık balla temas etmez. Bal akımında, polen taşıma döneminde ve çiftleşme zamanında uygulanmaz; etiket hasattan sonra (geç sonbahar) ya da akımdan 1-1,5 ay önce (erken ilkbahar) uygulamayı önerir.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026", "HBS-UOO-BAYVAROL"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'beeraz', 2, '{
    "name": "Beeraz",
    "activeIngredient": "amitraz 500 mg/şerit",
    "licenseHolder": "Albafarma Hayvan Sağlığı Ürünleri A.Ş.",
    "licenseNumber": "28/010",
    "licenseDate": "2018-07-26",
    "applicationMethod": "kovan içi ahşap şerit",
    "doseText": "1-5 çerçeveli koloniye 1 şerit, 6-10 çerçeveli koloniye 2 şerit; zayıf kolonide şerit ikiye kesilebilir",
    "treatmentDays": {"min": 28, "max": 42},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": null,
    "withdrawalNote": "Etikette gün yok: tedavi süresince alınan bal insan tüketimine sunulmaz. Bal tutumuna 6 hafta kala ve bal tutumu süresince uygulanmaz; etiket hasattan sonra (geç sonbahar) ya da akımdan 4-6 hafta önce (erken ilkbahar) uygulamayı önerir.",
    "prescriptionRequired": true,
    "sources": ["HBS-2026", "HBS-UOO-BEERAZ"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'beevarflu', 3, '{
    "name": "Beevarflu",
    "activeIngredient": "flumetrin 3,6 mg/şerit",
    "licenseHolder": "Albafarma Hayvan Sağlığı Ürünleri A.Ş.",
    "licenseNumber": "28/011",
    "licenseDate": "2018-07-26",
    "applicationMethod": "kovan içi ahşap şerit",
    "doseText": "7-8 dolu çerçeveli genç/küçük koloniye 2 şerit; büyük koloniye 4 şerit",
    "treatmentDays": {"min": 28, "max": 42},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": 0,
    "withdrawalNote": "Kullanım zamanına bakılmaksızın bal için arınma gerekmez. Bal akımında ve çiftleşme zamanında uygulanmaz; etiket hasattan sonra ya da akımdan 4-6 hafta önce uygulamayı önerir.",
    "prescriptionRequired": true,
    "sources": ["HBS-2026", "HBS-UOO-BEEVARFLU"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'checkmite', 4, '{
    "name": "CheckMite",
    "activeIngredient": "kumafos 1,36 g/şerit",
    "licenseHolder": "Elanco Hayvan Sağlığı Ltd. Şti.",
    "licenseNumber": "015/0097",
    "licenseDate": "2023-06-20",
    "applicationMethod": "kovan içi şerit",
    "doseText": "Kovana 2 şerit, yavrulu bölgede iki petek arasına; şerit bir kez kullanılır; yılda en fazla 2 uygulama",
    "treatmentDays": {"min": 42, "max": 42},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": 0,
    "withdrawalNote": "Bal için 0 gün. Bal hasadı döneminde uygulanmaz; hasadın başlamasından en az 42 gün önce ya da hasattan sonra uygulanır. Kumafos balmumunda birikir, tedavi gören kovanın mumu insan tüketiminde kullanılmaz. Ana arı yetiştirmede kullanılmaz.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026", "HBS-UOO-CHECKMITE"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'fumbee', 5, '{
    "name": "Fumbee",
    "activeIngredient": "flumetrin 3,6 mg/şerit",
    "licenseHolder": "Teknovet İlaç San. ve Tic. A.Ş.",
    "licenseNumber": "029/0071",
    "licenseDate": "2021-03-03",
    "applicationMethod": "kovan içi şerit",
    "doseText": "Zayıf/oğul koloni (4-5 arılı çerçeve) 2 şerit; normal ve güçlü koloni (6+ arılı çerçeve) 3-4 şerit",
    "treatmentDays": {"min": 42, "max": 42},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": null,
    "withdrawalNote": "Etikette gün yok: bal akımı ve polen toplama süresince kullanılmaz; tedaviden sonra ilkbahara kadar insan tüketimi için bal ve diğer arı ürünleri üretilmez. Ballık eklenen kolonide acil durum dışında kullanılmaz. Etiket hasattan sonraki sonbaharı ve erken ilkbaharı önerir.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026", "HBS-UOO-FUMBEE"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'polyvar_yellow', 6, '{
    "name": "PolyVar Yellow 275 mg",
    "activeIngredient": "flumetrin 275 mg/şerit",
    "licenseHolder": "Elanco Hayvan Sağlığı Ltd. Şti.",
    "licenseNumber": "015/0076",
    "licenseDate": "2021-08-18",
    "applicationMethod": "uçuş deliğine takılan şerit (HBS''de: kovan içi)",
    "doseText": "Standart kovana 2 şerit, uçuş deliğine geçit olarak; şerit kesilmez",
    "treatmentDays": {"min": 63, "max": 63},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": 0,
    "withdrawalNote": "Bal için 0 gün. Bal akımı ve polen toplama süresince kullanılmaz; tedaviden sonra ilkbahara kadar insan tüketimi için bal ve diğer arı ürünleri üretilmez. Tedavi hasattan kısa süre sonra başlar, en az 9 hafta sürer, 4 ayı geçmez.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026", "HBS-UOO-POLYVAR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'varodur', 7, '{
    "name": "Varodur",
    "activeIngredient": "flumetrin 3,60 mg/şerit",
    "licenseHolder": "Ekofarma Veteriner Ürünleri İlaç Medikal Gıda Yem Katkı Maddeleri San. ve Tic. A.Ş.",
    "licenseNumber": "028/0041",
    "licenseDate": "2019-02-18",
    "applicationMethod": "kovan içi şerit",
    "doseText": "Genç/küçük koloniye 1-2 şerit, normal/güçlü koloniye 2-4 şerit (7-8 dolu çerçeveye 2, büyük koloniye 4)",
    "treatmentDays": {"min": 28, "max": 42},
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": "no",
    "finishBeforeFlowDays": null,
    "withdrawalDays": 0,
    "withdrawalNote": "Bal için arınma gerekmez. Tedaviden sonra ilkbahara kadar balmumu dahil baldan başka arı ürünleri insan tüketiminde kullanılmaz. Bal tutumu süresince uygulanmaz; etiket hasattan sonra ya da akımdan 4-6 hafta önce uygulamayı önerir.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026", "HBS-UOO-VARODUR"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'rulamit_va', 8, '{
    "name": "Rulamit-Va",
    "activeIngredient": "amitraz (ikincil kopyaya göre 265 mg/karton plaka)",
    "licenseHolder": "Teknovet İlaç San. ve Tic. A.Ş.",
    "licenseNumber": "006/0535",
    "licenseDate": "1986-10-10",
    "applicationMethod": "HBS''de: kovan içi şerit; ikincil kopyaya göre körükte yakılarak uçuş deliğine verilir",
    "doseText": "Uçuş deliğine 7 püf; 3 gün arayla 3 kez (ikincil kopya)",
    "treatmentDays": null,
    "minOutdoorTempC": 14,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": null,
    "finishBeforeFlowDays": null,
    "withdrawalDays": 30,
    "withdrawalNote": "İkincil kopyaya göre son uygulamadan sonraki 30 gün içinde alınan bal kullanılmaz; erken ilkbahar ya da geç sonbaharda, akşam uygulanır; Haziran-Eylül arasında uygulanmaz; kışın 14°C üstü havada. HBS''de ÜÖÖ belgesi yok; prospektüsle doğrulanmalı.",
    "prescriptionRequired": true,
    "sources": ["HBS-2026", "VETREHBERI"],
    "reviewStatus": "secondary"
  }'::jsonb),
  ('treatment_products', 'rulamit', 9, '{
    "name": "Rulamit",
    "activeIngredient": "amitraz",
    "licenseHolder": "Teknovet İlaç San. ve Tic. A.Ş.",
    "licenseNumber": null,
    "licenseDate": null,
    "applicationMethod": "kovan içi şerit",
    "doseText": null,
    "treatmentDays": null,
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": null,
    "finishBeforeFlowDays": null,
    "withdrawalDays": null,
    "withdrawalNote": "HBS listesinde var, ancak ÜÖÖ belgesi yüklenmemiş; doz ve arınma bilgisi alınamadı.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'vamitrat_va', 10, '{
    "name": "Vamitrat-Va",
    "activeIngredient": "amitraz",
    "licenseHolder": "Teknovet İlaç San. ve Tic. A.Ş.",
    "licenseNumber": null,
    "licenseDate": null,
    "applicationMethod": "kovan içi şerit",
    "doseText": null,
    "treatmentDays": null,
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": null,
    "finishBeforeFlowDays": null,
    "withdrawalDays": null,
    "withdrawalNote": "HBS listesinde var, ancak ÜÖÖ belgesi yüklenmemiş; doz ve arınma bilgisi alınamadı.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026"],
    "reviewStatus": "verified"
  }'::jsonb),
  ('treatment_products', 'varroset', 11, '{
    "name": "Varroset",
    "activeIngredient": "amitraz",
    "licenseHolder": "Albafarma Hayvan Sağlığı Ürünleri A.Ş.",
    "licenseNumber": null,
    "licenseDate": null,
    "applicationMethod": "kovan içi tütsü kağıdı",
    "doseText": null,
    "treatmentDays": null,
    "minOutdoorTempC": null,
    "maxOutdoorTempC": null,
    "usableWithHoneySupers": null,
    "finishBeforeFlowDays": null,
    "withdrawalDays": null,
    "withdrawalNote": "HBS listesinde var, ancak ÜÖÖ belgesi yüklenmemiş; doz ve arınma bilgisi alınamadı.",
    "prescriptionRequired": null,
    "sources": ["HBS-2026"],
    "reviewStatus": "verified"
  }'::jsonb)
on conflict (table_name, code) do update
   set sort_order = excluded.sort_order, data = excluded.data
 where i.sort_order is distinct from excluded.sort_order
    or i.data is distinct from excluded.data;
