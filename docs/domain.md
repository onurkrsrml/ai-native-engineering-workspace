# Domain

IT Envanter, çalışan sayısında alt veya üst sınır olmadan BT ekiplerinin hangi cihazı kime teslim edebileceğini ve son doğrulamayı görmesini sağlar. Kaynak `it-envanter-domain-brief.pdf` v1.0 ve onaylı görüşme kararlarıdır. PDF'deki çalışan aralığı kaldırılmıştır. Pilot yükü kapasite sınırı oluşturmaz.

## Ubiquitous language
Varlık (Asset) tekil cihazdır. Demirbaş etiketi (Asset tag) kurum içinde kalıcıdır. Teslim (Handover) kabul sürecini, zimmet (Assignment) kabul sonrası sorumluluğu, iade (Check-in) fiziksel dönüşü ifade eder. Sayım (Stocktake) sırasında gözlem (Observation) ile kayıt çelişirse sayım farkı (Discrepancy) açılır. Lisans hakkı (Entitlement) dönem kapasitesini, koltuk tahsisi (Seat allocation) kişi kullanımını belirler. Hizmetten çıkarma (Retirement) kartı kapatır. Denetim izi (Audit trail) kararları korur.

## Business rules
- BR-1 Her varlık ayrı kimlik taşır. Yönetim kategori bazında tekil takibi seçer. Serisiz ekipmana fiziksel kontrolden sonra etiket verilir. Monitör, klavye, fare ve adaptör ayrı izlenebilir. Kablo ve pil gibi sarflar v1 dışındadır. QR yalnız oturum gerektiren kart bağlantısıdır.
- BR-2 XLSX/CSV sütun eşleme ve önizlemede yeni, eşleşen ve sorunlu satırlar ayrılır. Önce etiket aranır. Üretici ve geçerli seri birlikte aday belirler. Boş veya N/A seri ve model benzerliği eşleştirme yapmaz. Çelişen anahtarlar incelemeye gider. Geçerli satırlar onaylanır, hatalar gerekçeyle indirilir. Dosya özeti ve satır tekrarında yeni cihaz açılmaz. Eski kullanıcı adı yalnız teslim önerisidir.
- BR-3 Teslime ve sevke uygun cihaz STOKTA olmalı, açık talebi ve çözülmemiş farkı olmamalıdır. Sevkte TRANSFERDE iki deponun da kullanılabilir stoğu dışındadır. Hedef kabulünde KONTROLDE olur.
- BR-4 Talep cihazı ayırır. Alıcı veya ortak alan sorumlusu oturumda onaylar. Ret gerekçesi ya da görevli iptali ayırmayı kaldırır. Kategori, departman ve lokasyonun gerektirdiği ek imzalı dosyalar tamamlanmadan kabul kesinleşmez. Zaman damgalı PDF tutanak otomatik oluşur. Toplu tutanakta her cihazın zimmeti ayrıdır. Belgeler sürümlenir. Oturum onayı ve elektronik imza ayrı kaydedilir.
- BR-5 Fiziksel iade yalnız dönen kalemin zimmetini kapatır. Kondisyon, hasar ve fotoğraf kaydedilebilir. Devir için iade ve kontrol gerekir. İşten ayrılışta açık zimmetler ve lisanslar listelenir. Eksik kalem sorumlu ve vadeyle açık kalır. Pasife alma geçmişi ve yükümlülükleri korur. Lisanslar tek tek geri alınır.
- BR-6 STOKTA → KULLANIMDA → KONTROLDE → STOKTA olağan döngüdür. Arızada KONTROLDE → SERVİSTE → KONTROLDE uygulanır. Tek açık servis, sağlayıcı, sevk, beklenen ve gerçek dönüş, sonuç izlenir. Farklı cihazla değişimde yeni kart eskisine bağlanır. İkame zimmeti ayrıdır. Garanti bitişi kullanımı durdurmaz.
- BR-7 STOKTA veya KONTROLDE cihaz açık zimmet, teslim ve servis yoksa gerekçe, teslim belgesi, gerekiyorsa veri temizleme kanıtı ve bağımsız BT sorumlusu onayıyla HİZMET DIŞI olur. Etiket tekrar verilmez. Olay tutanaklı BT kayıp onayı açık talep ve zimmeti gerekçeyle kapatır. KAYIP cihaz bulunursa kontrole girer.
- BR-8 Sayım açılışında konum ve sürümler dondurulur. Tekrar tarama sayıyı artırmaz. Kayıtlı ve son görülen konum ayrı gösterilir. Hareket saati dikkate alınır. Bilinmeyen etiket, farklı konum ve eksik cihaz incelemeye gider. Tarama zimmeti değiştirmez. Eksiklik kayıp kararı oluşturmaz. Her fark için sorumlu, gerekçeli karar ve kanıt olmadan dönem kapanmaz. Rapor ilk listeyi, gözlemleri ve kararları saklar.
- BR-9 Uzak çalışan QR, elle etiket veya fotoğrafla teyit sunar. Kurum yöntem ve kanıtları belirler. Yönetici veya BT onayı ayrı tutulur, fiziksel sayım oranına girmez. Gecikme takip listesine girer. Mobil tarama kamera izni yoksa elle yapılır. Başarı için sunucu onayı gerekir.
- BR-10 v1 koltukları kişi bazlıdır. Kurulum hak tüketmez. Aynı hak ve kişi için tek açık tahsis olabilir. Son koltuk talepleri sözleşme kilidiyle sıralanır. Süre bitince yeni tahsis durur. Yenileme geçmişi koruyan yeni hak açar. Aktarım kapasite denetimi ve onay gerektirir.
- BR-11 Pano sayıları aynı filtreli listelerle eşleşir. Gecikme vadesi geçmiş açık zimmetlerden, boş koltuk geçerli kapasiteden etkin tahsisler düşülerek hesaplanır.
- BR-12 Kesin katalog eşleşmesi önce aranır. Yerel model yalnız izinli aday veya BELİRSİZ ve kısa gerekçe önerir. Liste dışı yanıt reddedilir. Model sürümü, öneri ve insan kararı kaydedilir. Zaman aşımında elle eşleme yapılır. Model cihaz kimliği, teslim veya hak kararı veremez.

### Bildirimler
Kurum saat diliminde değiştirilebilir varsayılanlar aşağıdadır. Rol, kullanıcı ve lokasyon bazında yönlendirme ve üst yöneticiye bildirim tanımlanabilir. Tekrarlar engellenir, tamamlanan işin bekleyen uyarıları iptal edilir.

| Olay | Zaman |
|---|---|
| Garanti / lisans bitişi | Sırasıyla 90, 30, 7 / 90, 60, 30, 7 gün önce |
| İade / gecikmiş iade | 7, 3, 1 gün önce / her gün |
| Servis dönüşü ve uzaktan teyit | 3 ve 1 gün önce |
| Sayım ve denetçi erişim bitişi | 7 ve 1 gün önce |
| Bekleyen teslim | 24 ve 48 saat sonra |
| Açık sayım farkı | 3 ve 7 gün sonra |

### Saklama
Başlangıç önerileri kurumun hukuk ve KVKK sorumlularınca canlıya geçmeden önce kayıt türü ve erişim bazında onaylanır. Yönetim panelinden sürümlü değiştirilebilir. Varlık geçmişi çıkıştan, zimmet ve iade belgeleri kapanıştan, sözleşme ve lisanslar bitişten itibaren 10 yıl tutulur. Servis kapanışından itibaren 5 yıl, sayım raporları ve denetim kayıtları 5 yıl, pasif çalışan kişisel verileri ayrılıştan itibaren 2 yıl, kaynak dosyalar ve hata kayıtları 90 gün, bildirim geçmişi 1 yıl hedeflenir. Açık yükümlülük, inceleme veya hukuki koruma silmeyi durdurur. Süre sonunda yetkili onaylı ve denetimli anonimleştirme veya silme uygulanır. Arşiv erişimi yetki gerektirir.

## Key domain invariants
Her kurumsal kayıt org_id taşır ve ilişkiler aynı kurumda kalır. Cihaz başına en fazla bir bekleyen teslim ve bir açık zimmet vardır. Kapasite aşılamaz. Veritabanı kısıtları ve işlem sınırı zorunludur. Sürüm çakışmasında teslim kararı, zimmet, durum ve olay birlikte geri alınır. Aynı yetkili isteğin aynı kimlikle tekrarı ilk sonucu döndürür. Olay günlüğüne yalnız ekleme yapılır. Düzeltme özgün olaya bağlıdır.

## Sensitive areas
Kimlik, rol ve izinler, kurum izolasyonu, kişisel veriler, denetim izi, kayıp ve çıkış, toplu silme, anonimleştirme, toplu aktarım, hassas dışa aktarım, geçmiş düzeltme, saklama ve AI ayarları hassastır. Bu alanlarda netleştirme dahil tüm kararlar insana aittir. Her düzeltme bağımsız incelenir. Her kriter kasıtlı bozulma testiyle kanıtlanır. İşlem yetkileri security.md içindedir.

## Yol haritası
v1 ana ekranları Genel bakış, Envanter, Zimmetler, Sayım, Lisanslar ve Ayarlar'dır. Liste kategori, konum, durum ve garantiyle süzülür, toplu etiket basılır. Varlık kartı hareket ve belge geçmişini gösterir. Uyarılar uygulama içidir. v2 personel dizini, OIDC SSO, salt okunur cihaz yönetimi entegrasyonu, kurulum karşılaştırması, çevrimdışı sayım ve e-posta getirir. v3 cihaz ve eşzamanlı kullanıcı lisansları, yenileme bütçesi, şubeler arası stok ve servis maliyetine dayalı değişim planlamasını kapsar.
