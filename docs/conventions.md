# Conventions

## Language
- Chat language (interviews, sessions): Türkçe (tr)
- Document language (docs/, specs, plans, ADRs, review and verify reports): Türkçe (tr)
- ANEW çekirdeği, şablon başlıkları, protokol alanları ve durum değerleri İngilizce kalır. Kod ve dal adları İngilizce, yorumlar ve commit açıklamaları Türkçedir. Türkçe arayüz metinleri merkezi çeviri dosyalarından gelir.

## Language & framework versions
- C# 14, .NET ve ASP.NET Core 10 LTS, EF Core ve Npgsql 10, PostgreSQL 18. nArchitecture uyumluluğu ilk planda doğrulanır. FluentValidation, Serilog, Hangfire, ClosedXML, QRCoder ve isteğe bağlı Microsoft.Extensions.AI üzerinden yerel Ollama.
- Node.js 24 LTS, React 19.x, TypeScript 6.x, Vite, shadcn/ui, Tailwind CSS 4, TanStack Query ve Table, React Hook Form, Zod, React Router. Tam sürümler uyumluluk ve lisans denetimi sonrası kilitlenir.
- Docker Compose ve Nginx yapılandırması deploy/docker altında tutulur. İmaj sürümleri sabitlenir.

## Naming
C# sınıf, metot ve özellikleri PascalCase, parametre ve değişkenler camelCase, özel alanlar _camelCase, arayüzler I önekli, asenkron metotlar Async son eklidir. React bileşenleri PascalCase, hook adları use öneklidir. Tablo ve sütunlar snake_case, /api/v1/ yolları kebab-case kullanır.

## Error handling
FluentValidation girişleri, Domain iş kurallarını denetler. Merkezi middleware RFC 9457 Problem Details, kararlı hata kodu ve istek kimliği döndürür. Boş catch, iç hata ayrıntıları ve doğrudan entity yanıtı yasaktır. Asenkron işlemlere CancellationToken aktarılır. Gerekçesiz .Result ve .Wait() kullanılmaz.

## Data rules
UUID v7, UTC timestamptz, takvim için DateOnly/date, ISO 8601 API tarihleri, kurum saat diliminde vade, decimal(19,4) para ve ISO 4217 kodu, UTF-8 kullanılır. Null açıkça modellenir. Kritik yazmalar idempotenttir. Sürümle iyimser eşzamanlılık, tekillik kısıtları ve kapasitede satır kilidi uygulanır. Silme politikası domain.md içindedir.

## Known traps

- POSIX kabuğunda `export VAR="$(…)"` komutun hatasını `set -e` altında bile gizleyebilir. Önce değeri ata ve doğrula, ardından dışa aktar.

- TanStack Query çevrimdışıyken istekleri bekletebilir. `paused` başarılı boş okuma sayılmaz. Yerel API için okuma ve yazmada `networkMode: "always"` kullan.
- Playwright, Chromium'u varsayılan olarak `--disable-back-forward-cache` ile başlatır. Geri-ileri önbelleğini sınarken tam Chromium'u `channel: "chromium"` ile seç, bu argümanı `ignoreDefaultArgs` ile çıkar ve belgenin gerçekten geri yüklendiğini `pageshow.persisted` ile doğrula.
- N+1 için projection ve kontrollü yükleme, salt okumada AsNoTracking kullanılır. Liste filtreleme, sıralama ve sayfalama sunucudadır. Büyük tablolarda gerekirse sanallaştırma uygulanır.
- Merkezi kurum filtresi izolasyon testleriyle korunur. İşlem içinde dış servis çağrılmaz. Outbox ve Hangfire tekrarları güvenli olmalıdır.
- Büyük Excel girdileri sınırlı ve parçalı işlenir. Türkçe arama ve kimlik karşılaştırmalarında kültür açıkça seçilir.
- TanStack Query anahtarlarına kurum kapsamı eklenir. Hesap veya kurum değişince önbellek temizlenir. Yazma sonrası ilgili sorgular geçersiz kılınır. Çift gönderim arayüzde de engellenir.
- Fonksiyonel bileşenler ve Hooks kullanılır. Yeniden çizim ölçümle iyileştirilir. Her veri ekranı yükleme, boş ve hata durumlarını kapsar. Mobil uyum, kamera yerine elle giriş ve WCAG 2.2 AA hedeflenir.
- Üretimde kontrolsüz migration yasaktır. Geri dönüş planı incelenir. nArchitecture ve paket güncellemelerinde özelleştirmeler ve uyumluluk test edilir.
- Her değişiklikte mevcut kod ve bağımlılıklar önce incelenir, sonrasında önceki kod, etkilenen modüller, testler ve belgeler güncel davranışa göre gözden geçirilir. SOLID, DRY, KISS ve YAGNI gözetilir. Tekrar, ölü kod, gereksiz soyutlama ve kalıcı geçici çözüm önlenir. Yeni risk, kök neden, önlem ve teknik borç kaydedilir. Belirsizlik açıklanır, karar gerekçelendirilir, kanıtsız tamamlanma bildirilmez.

## Enforced by tooling
İskeletle etkinleşecek kontroller C# Nullable Reference Types, TypeScript strict, gerekçesiz any yasağı, OpenAPI'den üretilmiş istemci tipleri, derleme, biçim, lint ve mimari testlerdir.
