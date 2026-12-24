-- Referans içerik: iklim profilleri ve illerin profili (TODO.md T4.2).
-- ÜRETİLMİŞ DOSYA, elle düzenlenmez: kaynak docs/icerik/*.csv, üretim
-- `node scripts/generate-reference-seeds.mjs`. `data` alanlarının şeması ve doğrulaması
-- src/domain/reference/*.ts'tedir (src/domain/reference/seed.test.ts).
--
-- Tekrar çalıştırılabilir: tablo manifestte yoksa eklenir, seed'de olmayan kodlar silinir, yeni
-- satırlar eklenir, değişen satırlar güncellenir. Sürüm (reference_tables.version) değişiklik
-- olan her deyimde bir artar; hiçbir şey değişmezse artmaz.

insert into public.reference_tables (name)
values ('climate_profiles')
on conflict (name) do nothing;

delete from public.reference_items
 where table_name = 'climate_profiles'
   and code not in (
     'trakya', 'marmara', 'ege', 'akdeniz', 'ic_anadolu', 'karadeniz_bati', 'karadeniz_dogu',
     'dogu_anadolu', 'guneydogu_anadolu'
   );

insert into public.reference_items as i (table_name, code, sort_order, data)
values
  ('climate_profiles', 'trakya', 1, '{
    "name": "Trakya",
    "regionDescription": "Marmara Bölgesi''nin Trakya kesimi: Edirne, Kırklareli, Tekirdağ",
    "koppenClasses": ["Csa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [{"from": 7, "to": 7}],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Ana akım ayçiçeği (Temmuz); kolza ve ıhlamur da var. Kritik ilkbahar (Ocak-Mart) ve sonbahar bakımı (Eylül) ülke geneli ifadelerdir, bölgeye göre doğrulanmalı.",
    "provinces": [
      {"plate": "22", "name": "Edirne", "sources": ["WIKI-ILLER", "SIRALI"], "reviewStatus": "secondary"},
      {"plate": "39", "name": "Kırklareli", "sources": ["WIKI-ILLER", "SIRALI"], "reviewStatus": "secondary"},
      {"plate": "59", "name": "Tekirdağ", "sources": ["WIKI-ILLER", "SIRALI"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'marmara', 2, '{
    "name": "Marmara (Trakya dışı)",
    "regionDescription": "İstanbul, Kocaeli, Sakarya, Yalova, Bilecik, Bursa, Balıkesir, Çanakkale",
    "koppenClasses": ["Csa", "Cfa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [{"from": 6, "to": 7}],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Ana akım kestane ve ıhlamur (Haziran-Temmuz); Güney Marmara''da ayçiçeği, püren de var. İstanbul''un Avrupa yakası Trakya''dadır ama tek profil verildi. Kritik ilkbahar ve sonbahar ayları ülke geneli ifadelerdir.",
    "provinces": [
      {"plate": "10", "name": "Balıkesir", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "11", "name": "Bilecik", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "16", "name": "Bursa", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "17", "name": "Çanakkale", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "34", "name": "İstanbul", "sources": ["WIKI-ILLER"], "reviewStatus": "expert_review_required"},
      {"plate": "41", "name": "Kocaeli", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "54", "name": "Sakarya", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "77", "name": "Yalova", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'ege', 3, '{
    "name": "Ege",
    "regionDescription": "İzmir, Manisa, Aydın, Denizli, Muğla, Afyonkarahisar, Kütahya, Uşak",
    "koppenClasses": ["Csa", "Csb", "Cfa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [{"from": 8, "to": 11}],
    "autumnCareStartMonth": null,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "8-11 yalnızca kıyı kesimdeki çam (salgı) akımıdır; iç Ege (Afyonkarahisar, Kütahya, Uşak) için akım ayı bulunamadı. Pamuk 7-8. Çam akımı sürdüğü için ülke geneli ''Eylül''de sonbahar bakımı'' bu profile uymuyor, boş bırakıldı. Kıyı ve iç Ege''nin ayrı profil olması uzmana sorulmalı.",
    "provinces": [
      {"plate": "03", "name": "Afyonkarahisar", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "09", "name": "Aydın", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "20", "name": "Denizli", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "35", "name": "İzmir", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "43", "name": "Kütahya", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "45", "name": "Manisa", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "48", "name": "Muğla", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "64", "name": "Uşak", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'akdeniz', 4, '{
    "name": "Akdeniz",
    "regionDescription": "Antalya, Isparta, Burdur, Mersin, Adana, Hatay, Osmaniye, Kahramanmaraş",
    "koppenClasses": ["Csa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [{"from": 4, "to": 5}],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Ana akım narenciye (Nisan) ve okaliptüs (Nisan-Mayıs); turunçgil balı Mayıs''ta alınır. Narenciye yalnızca kıyı illeri için (Antalya, Mersin, Adana, Hatay); iç kesim (Isparta, Burdur, Kahramanmaraş) için akım ayı bulunamadı. Kritik ilkbahar ve sonbahar ayları ülke geneli ifadelerdir.",
    "provinces": [
      {"plate": "01", "name": "Adana", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "07", "name": "Antalya", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "15", "name": "Burdur", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "31", "name": "Hatay", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "32", "name": "Isparta", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "33", "name": "Mersin", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "46", "name": "Kahramanmaraş", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "80", "name": "Osmaniye", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'ic_anadolu', 5, '{
    "name": "İç Anadolu",
    "regionDescription": "Ankara, Konya, Kayseri, Eskişehir, Sivas, Kırıkkale, Aksaray, Karaman, Kırşehir, Niğde, Nevşehir, Yozgat, Çankırı",
    "koppenClasses": ["BSk", "Csa", "Csb", "Cfa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Ana akım kır çiçekleri; ay aralığı kaynakta yok. Kır yoncası Nisan-Ağustos, kekik Mayıs-Ağustos çiçeklenir; kurak meralar Haziran sonunda sararır. Kritik ilkbahar ve sonbahar ayları ülke geneli ifadelerdir.",
    "provinces": [
      {"plate": "06", "name": "Ankara", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "18", "name": "Çankırı", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "26", "name": "Eskişehir", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "38", "name": "Kayseri", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "40", "name": "Kırşehir", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "42", "name": "Konya", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "50", "name": "Nevşehir", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "51", "name": "Niğde", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "58", "name": "Sivas", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "66", "name": "Yozgat", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "68", "name": "Aksaray", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "70", "name": "Karaman", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "71", "name": "Kırıkkale", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'karadeniz_bati', 6, '{
    "name": "Batı ve Orta Karadeniz",
    "regionDescription": "Zonguldak, Bartın, Karabük, Kastamonu, Sinop, Samsun, Amasya, Çorum, Tokat, Bolu, Düzce",
    "koppenClasses": ["Cfa", "Cfb", "Csa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [{"from": 6, "to": 7}],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Ana akım kestane ve ıhlamur (Haziran-Temmuz); taflan Mart''ta polen verir; orman gülü (deli bal) Mayıs-Haziran. Bölünme TÜİK İBBS TR8/TR9 sınırına göre yapıldı. Kritik ilkbahar ve sonbahar ayları ülke geneli ifadelerdir.",
    "provinces": [
      {"plate": "05", "name": "Amasya", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "14", "name": "Bolu", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "expert_review_required"},
      {"plate": "19", "name": "Çorum", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "37", "name": "Kastamonu", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "55", "name": "Samsun", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "57", "name": "Sinop", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "60", "name": "Tokat", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "expert_review_required"},
      {"plate": "67", "name": "Zonguldak", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "74", "name": "Bartın", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "78", "name": "Karabük", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "81", "name": "Düzce", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "expert_review_required"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI", "WIKI-IBBS"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'karadeniz_dogu', 7, '{
    "name": "Doğu Karadeniz",
    "regionDescription": "Ordu, Giresun, Trabzon, Rize, Artvin, Gümüşhane, Bayburt",
    "koppenClasses": ["Cfa", "Cfb", "Csa", "Csb", "Dsb"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [{"from": 6, "to": 7}],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Ana akım kestane (Haziran-Temmuz); püren Ağustos-Ekim. Yüksek yaylalarda kar Temmuz-Ağustos''a kadar kalabilir, bu yüzden kıyı ile yayla arasında aylar çok kayar. Kritik ilkbahar ve sonbahar ayları ülke geneli ifadelerdir.",
    "provinces": [
      {"plate": "08", "name": "Artvin", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "28", "name": "Giresun", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "29", "name": "Gümüşhane", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "52", "name": "Ordu", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "53", "name": "Rize", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "61", "name": "Trabzon", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "secondary"},
      {"plate": "69", "name": "Bayburt", "sources": ["WIKI-ILLER", "WIKI-IBBS"], "reviewStatus": "expert_review_required"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI", "WIKI-IBBS"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'dogu_anadolu', 8, '{
    "name": "Doğu Anadolu",
    "regionDescription": "Erzurum, Erzincan, Kars, Ağrı, Ardahan, Iğdır, Malatya, Elazığ, Tunceli, Bingöl, Muş, Bitlis, Van, Hakkâri",
    "koppenClasses": ["Dfb", "Dsa", "Dsb", "Csa", "BSk"],
    "criticalSpringMonths": [],
    "firstInspectionMonth": null,
    "mainFlowMonths": [],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "Yüksek yaylalarda yayla balı Ağustos''ta alınır; geven (Van-Hakkâri) Haziran sonuna kadar çiçekte. Ülke geneli ''Ocak-Mart kritik ilkbahar'' ifadesi bu soğuk profile uymayabilir, boş bırakıldı. Sonbahar ayı ülke geneli ifadedir.",
    "provinces": [
      {"plate": "04", "name": "Ağrı", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "12", "name": "Bingöl", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "13", "name": "Bitlis", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "23", "name": "Elazığ", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "24", "name": "Erzincan", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "25", "name": "Erzurum", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "30", "name": "Hakkâri", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "36", "name": "Kars", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "44", "name": "Malatya", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "49", "name": "Muş", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "62", "name": "Tunceli", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "65", "name": "Van", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "75", "name": "Ardahan", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "76", "name": "Iğdır", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb),
  ('climate_profiles', 'guneydogu_anadolu', 9, '{
    "name": "Güneydoğu Anadolu",
    "regionDescription": "Gaziantep, Kilis, Adıyaman, Şanlıurfa, Diyarbakır, Mardin, Batman, Siirt, Şırnak",
    "koppenClasses": ["Csa"],
    "criticalSpringMonths": [{"from": 1, "to": 3}],
    "firstInspectionMonth": null,
    "mainFlowMonths": [],
    "autumnCareStartMonth": 9,
    "winteringStartMonth": null,
    "typicalLastFrostMonth": null,
    "notes": "İl merkezleri Csa; Akçakale, Birecik, Ceylanpınar istasyonları BSh. Karacadağ''da geven balı (Haziran sonuna kadar), pamuk Temmuz-Ağustos; ana akım ayı kaynakta yok. Kritik ilkbahar ve sonbahar ayları ülke geneli ifadelerdir.",
    "provinces": [
      {"plate": "02", "name": "Adıyaman", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "21", "name": "Diyarbakır", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "27", "name": "Gaziantep", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "47", "name": "Mardin", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "56", "name": "Siirt", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "63", "name": "Şanlıurfa", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "72", "name": "Batman", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "73", "name": "Şırnak", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"},
      {"plate": "79", "name": "Kilis", "sources": ["WIKI-ILLER"], "reviewStatus": "secondary"}
    ],
    "sources": ["MGM-KOPPEN-2023", "UGURLUTEPE", "HAYGEM-2023", "AU-CAPAR", "SIRALI"],
    "reviewStatus": "expert_review_required"
  }'::jsonb)
on conflict (table_name, code) do update
   set sort_order = excluded.sort_order, data = excluded.data
 where i.sort_order is distinct from excluded.sort_order
    or i.data is distinct from excluded.data;
