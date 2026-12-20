# Architecture

## System overview
Kurum içi tek kurulumda nArchitecture tabanlı modüler monolit, Clean Architecture, CQRS ve DDD ilkeleri uygulanır. Nginx arkasındaki React istemcisi yalnız sürümlü REST/OpenAPI sözleşmesiyle konuşur. PostgreSQL tek veritabanıdır. Modüller kendi verilerini mantıksal olarak ayırır. Dosyalar kurum deposunda, referans ve özetleri veritabanındadır. Dağıtım Docker Compose ile yapılır.

## Modules / components and ownership

| Modül | Sorumluluk ve veri |
|---|---|
| Identity | Hesap, oturum, rol ve izin |
| Organization | Kurum ve departman |
| Personnel | Çalışan kartı ve ayrılış takibi |
| Location | Şube, bina, oda, depo ve sorumlu |
| Catalog | Kategori, üretici, model ve tekil takip politikası |
| Asset | Cihaz kimliği, etiket, durum, kayıtlı konum ve sürüm |
| Assignment | Teslim talebi, zimmet, iade ve devir |
| Transfer | Şubeler arası sevk ve kabul |
| Maintenance | Arıza, garanti, servis ve değişim |
| Stocktake | Sayım listesi, gözlem, fark ve mutabakat |
| Licensing | Sözleşme, dönemsel hak ve koltuk tahsisi |
| Procurement | Tedarikçi ve sipariş referansı |
| Document | Tutanak, kanıt, dosya özeti ve sürüm |
| ImportExport | Dosya eşleme, satır kararı ve dışa aktarım |
| Notification | Bildirim, tekrar önleme ve hatırlatma |
| Reporting | Filtreli okuma modelleri ve pano |
| Audit | Eklemeli denetim izi |
| AI | İsteğe bağlı katalog önerisi ve model sürümü |
| Settings | Kurumsal ayarlar ve politika sürümleri |

## Communication rules
Her katmanda modül klasörleri bulunur. Komutlar yazmayı, sorgular okumayı yürütür. Modüller arası anlık kararlar açık uygulama sözleşmelerinden geçer. Teslim kabulünde Assignment, Asset ve Audit aynı PostgreSQL işlemini paylaşır. Belge referansı da bu işlemde kesinleşir. Hata halinde tamamı geri alınır. Domain olaylarından doğan bildirimler aynı işlemde outbox'a yazılır. Hangfire tüketicisi yinelenen mesajı ikinci kez işlemez. AI kapalıyken elle eşleme çalışır.

## Forbidden dependencies (make them testable)
- `src/backend/ITInventory.Domain` diğer proje katmanlarına ve altyapıya bağımlı olamaz. Application yalnız Domain'e dayanır. EF Core, HTTP ve dosya sistemi ayrıntılarını içermez.
- Persistence ve Infrastructure, Application portlarını uygular ve Domain'i kullanabilir. WebAPI bu iki katmana yalnız bağımlılık kaydında erişir. Controller iş kuralı içermez.
- Başka modülün repository veya iç türlerine erişim ve tablolarına doğrudan yazma yasaktır. NetArchTest katman ve ad alanı sınırlarını denetler. SQL erişimi ayrıca inceleme ve entegrasyon testine tabidir.
- `src/frontend/src` altında app, routes ve layouts akışı kurar. features her modülün ekran, istemci, bileşen, doğrulama ve testlerini tutar. shared ortak tasarım sistemini içerir ve features'a bağımlı olamaz.

## Deliberately out of scope
v1 çevrimiçi çalışır. Mikroservis, Redis, RabbitMQ ve Kubernetes için ölçülmüş ihtiyaç aranır. Muhasebe, amortisman, satın alma onayı, uzaktan cihaz yönetimi ve cihazdaki verinin silinmesi dış sistemlerdedir. Sonuç kanıtı varlığa bağlanır.

## v0.1.0 yerel denemesi
Settings içinde tek sentetik kayıt, onaylı alan sınırlarını denemek için yalıtılmıştır. React istemci aynı kaynaktaki /api/v1/trial üzerinden okur ve gövdesiz oluşturma ister. Nginx, Kestrel ve PostgreSQL arasındaki iki ağda TLS doğrulaması yapılır. Tekil sabit anahtar ve çakışma sonrası ayrı okuma aynı kimliği korur. OpenAPI üreticisi tools/openapi altında TypeScript 5 ile kilitlenir. React uygulaması TypeScript 6 kullanır.

## 0002 kurum erişimi denemesi

Identity, ASP.NET Core Identity doğrulayıcılarını kullanır ve sentetik hesapları, doğrulama aşamasını ve sunucu oturumlarını `identity` şemasında tutar. Parola ve TOTP işlemleri aynı hesap satırını kilitleyerek başarısız giriş sayacını günceller. Oturum kaydındaki hesap ve kurum çifti veritabanı kısıtıyla korunur. Çerez, sunucudaki iptal edilebilir kaydı bulmak için kullanılır.

Asset, Identity'nin doğruladığı kurum kapsamıyla `asset.inventory_preview` tablosundan sentetik Envanter içeriğini okur. Envanter izni Identity hesabından çözülür. Settings'in tek kayıt denemesi kendi rotasında yerel politikasıyla çalışır. Kimlik ve Envanter rotaları açık sentetik mod, Development ve yerel HTTPS proxy denetimi gerektirir.
