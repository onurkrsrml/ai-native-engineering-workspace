# Security

## Secrets
Parola, anahtar, oturum ve bağlantı sırları merkezi kasada yönetilir. Depoya, spec'e, prompt'a, sohbete ve hata ayıklama çıktısına girmez. .env Git dışında kalır. .env.example yalnız örnek değer içerir. Geliştirme, test ve üretim ayrılır. Aktarım TLS ile korunur. Depolama ve yedekler şifrelenir.

## Input & output
Sunucu sınırlarında tür, boyut, içerik ve yetki doğrulanır. Dosyalar zararlı yazılım taramasından geçer. CSV/XLSX formül enjeksiyonu önlenir. Parametreli sorgular, bağlama uygun çıktı kodlama, CSRF doğrulaması, güvenlik başlıkları, sınırlı CORS ve uç nokta bazlı hız sınırı uygulanır. Hatalarda istek kimliği verilir. Kişisel veriler, sırlar ve yığın izleri istemciye veya kontrolsüz loglara sızamaz.
Yerel Ollama için dış ağ varsayılan kapalıdır. Yalnız üretici, ham model metni ve izinli adaylar kişisel veriden arındırılarak gönderilir. Güvenilmeyen yanıt izinli aday listesiyle doğrulanır.

## AuthN / AuthZ
ASP.NET Core Identity ve HttpOnly, Secure, SameSite oturum çerezi kullanılır. En az 15 karakter, 5 başarısız denemede 15 dakika geçici kilit, 30 dakika hareketsizlik ve 12 saat mutlak süre uygulanır. Ayrıcalıklı hesaplarda TOTP MFA zorunludur. Kritik işlemler yeniden kimlik doğrulama gerektirir.

TOTP kurtarma kodları, süreli tek kullanımlık parola sıfırlama bağlantısı ve kullanıcının oturumlarını görüntüleyip uzaktan sonlandırabilmesi kurumsal pilotun önkoşullarıdır. Spec 0002, yalıtılmış ortamda sentetik hesaplarla oturum açmayı, etkin oturumdan çıkmayı ve kurum kapsamındaki yetkili erişimi doğrular. Pilot önkoşulları ayrı teslimde doğrulanır.

Varsayılan ret uygulanır. Her sorgu, değişiklik, belge indirme ve dışa aktarımda sunucu oturumdan aldığı kurumla rol, işlem, lokasyon, sahiplik ve süreyi denetler. Arayüz aynı izinleri yansıtır. Özel roller işlem bazında tanımlanabilir.

| Rol | İzin kapsamı |
|---|---|
| Sistem yöneticisi | Teknik yapılandırma, otomatik kurum verisi erişimi yok |
| Kurum yöneticisi | Kendi kurumunda kullanıcı, rol ve organizasyon |
| BT sorumlusu | Envanter, takip, kayıp ve çıkış onayı |
| Envanter görevlisi | Mal kabulü, teslim, iade, etiket ve sayım |
| Satın alma uzmanı | Tedarikçi, sözleşme, lisans ve yenileme |
| Departman yöneticisi | Kendi biriminde takip ve izinli onaylar |
| Çalışan | Kendi zimmetleri, talepleri ve lisansları |
| Denetçi | Yetkili lokasyonda süreli salt okuma |

Kritik talebi açan kendi talebini onaylayamaz. Toplu silme çift onay ister. Anonimleştirme yetkili onayı, izin değişikliği, saklama sürümü ve AI yapılandırması yönetici onayı gerektirir. Hassas dışa aktarım özel yetki, toplu içe aktarım önizleme, doğrulama ve kullanıcı onayı ister. Kritik işlemde nesne, aktör, gerekçe, zaman, istek kimliği ve hassas alanları maskelenmiş değişim kaydedilir. Uygulamadan denetim kaydı değiştirilemez veya silinemez.

## Dependencies
Yeni bağımlılık için insan onayı veya onaylı planda açık kayıt gerekir. İhtiyaç, alternatifler, ticari lisans uygunluğu, bakım, sürüm uyumu, doğrudan ve dolaylı CVE'ler incelenir. Kritik açık giderilmeden üretime çıkılmaz.

## Review lens
Her bağımsız incelemede güvenlik zorunludur. OWASP yetkilendirme, oturum ve dosya yükleme rehberleri esas alınır. Günlük şifreli yedek veritabanı, belgeler ve gerekli ayarları kapsar. Aylık geri yükleme provasında RPO ≤ 24 saat ve RTO ≤ 4 saat doğrulanır. Aktarım hataları, tarama başarısızlıkları ve bildirim kuyruğu izlenir.

## v0.1.0 yerel istisna
Yalnız yalıtılmış geliştirme makinesinde, Development ve açık deneme seçeneği birlikteyken sentetik deneme oturumsuzdur. Tarayıcı 127.0.0.1 ile sınırlandırılmış HTTPS girişini kullanır. Nginx kaynak adresi, hız ve başlıkları sınırlar. API güvenilir proxy anahtarını, host, origin ve yazma başlığını denetler. CORS açılmaz. Gerçek kimlik ve kurum bilgileri kabul edilmez. Özel anahtarlar depo dışındaki erişimi sınırlı yerel dizinde tutulur. Docker yönetim erişimi güven sınırı içindedir. Bu yığın ortak makinede, kurumsal ortamda veya üretimde çalıştırılmaz.
