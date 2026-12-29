# Spec 0002 — Kurum sınırını koruyan oturum ve yetkili erişim

- Status: Shipped
- Mode: strict
- Plan: `specs/plans/0002-plan.md`
- Self-critique: done

## Intent

BT ekibi, Envanter ekranına yalnız yetkili kullanıcıların erişebildiğini doğrulamak istiyor. Kullanıcı oturum açtığında yalnız kendi kurumunda kendisine verilen yetkilerle erişebilmeli. Başarı, iki sentetik kurum arasında erişim sınırının korunması ve kullanıcının oturumunu güvenle kapatabilmesiyle ölçülür. Varlık kaydı oluşturma ve listeleme ayrı bir spec kapsamındadır.

## Requirements

- Kullanıcı önceden tanımlanmış sentetik hesabıyla oturum açabilir ve oturumunu kapatabilir. Her iki sentetik kurumda envanter izni olmayan bir hesap, yalnız görüntüleme izni olan standart bir hesap ve Envanter ekranına erişebilen ayrıcalıklı bir BT sorumlusu hesabı bulunur. BT sorumlusu hesabı TOTP doğrulamasını tamamlayınca oturum açılır.
- Parola, geçici kilit ve oturum süreleri [güvenlik kurallarına](../../docs/security.md#authn--authz) uyar. Bir hesabın yanlış parola ve geçersiz TOTP gönderimleri aynı başarısız giriş sayacını artırır. Beş başarısız deneme 15 dakika geçici kilit uygular. Sayaç yalnız giriş başarıyla tamamlanınca veya kilit süresi sona erince sıfırlanır. Oturum 30 dakika hareketsizlikte veya başlangıcından 12 saat sonra sona erer.
- Sunucu, her korumalı erişimde geçerli oturumu, Envanter ekranını görüntüleme iznini ve kurum kapsamını doğrular. İzin verilene kadar erişim kapalıdır. Kurum kapsamı kullanıcının oturumundan alınır.
- Her sentetik kuruma farklı korumalı sentetik içerik atanır. Kullanıcı yalnız oturumundaki kuruma ait içeriği görebilir.

## User experience

- Flow: Kullanıcı oturum açma ekranına gelir, hesap bilgilerini girer ve gerekiyorsa doğrulama kodunu verir. Geçerli oturumu ve izni olan kullanıcı Envanter ekranını açabilir ve oturumunu kapatabilir.
- States: Oturum açma veya kod doğrulaması sırasında bekleme, giriş başarısızlığında veya geçici kilitte ortak Türkçe hata ve tekrar deneme, başarılı erişim, izin reddi, oturumun sona ermesi ve çıkış durumları gösterilir. Ortak hata hesabın varlığını veya durumunu açıklamaz. Oturum sona erdiğinde kullanıcı giriş ekranına yönlendirilir ve “Oturumunuz sona erdi. Yeniden giriş yapın.” mesajını görür.
- Design reference: Giriş, doğrulama ve korumalı ekran için bu bölümde belirtilen akış referanstır.
- Accessibility: Alanlar erişilebilir etiketlere sahiptir. Giriş, doğrulama ve çıkış klavyeyle tamamlanabilir. Odak görünürdür, hata ilgili alanla ilişkilidir ve kontrast WCAG 2.2 AA düzeyini karşılar.

## Constraints & out of scope

- Sensitive area: Kimlik, rol ve izinler, kurum izolasyonu. Kararlar insan onayına tabidir. Doğrulama, [hassas alan kurallarına](../../docs/domain.md#sensitive-areas) uyar.
- Yalıtılmış test ortamı ve sentetik hesaplar kullanılır. Kurumsal pilot, üretim kullanımı ve gerçek çalışan verisi bu teslimin kapsamı dışındadır.
- Hesap açma ve rol yönetimi ekranları, TOTP kurtarma kodları, süreli tek kullanımlık bağlantıyla parola sıfırlama ve kullanıcının kendi oturumlarını görüntüleme ya da uzaktan sonlandırma işlevleri kurumsal pilot öncesi ayrı kapsamdır. Bu teslim etkin oturumdan çıkışı içerir. Zimmet, sayım, lisans ve toplu aktarım bu teslimin kapsamı dışındadır.

## Acceptance criteria

- [x] AC-1 — Envanter izni olan ve ek doğrulama gerekmeyen sentetik hesap, geçerli bilgileriyle oturum açıp kendi kurumunun korumalı ekranını görür. Giriş isteği sürerken bekleme gösterilir ve aynı işlem yeniden başlatılamaz.
- [x] AC-2 — Geçersiz hesap bilgileriyle oturum açılmaz. Bilinmeyen hesap, yanlış parola, geçersiz TOTP ve kilitli hesap için hesap durumunu açıklamayan aynı Türkçe hata metni görünür ve yeniden deneme olanağı sunulur.
- [x] AC-3 — Ayrıcalıklı hesap, geçerli parola verdikten sonra TOTP adımına geçer. Kod eksik, geçersiz veya süresi dolmuşsa korumalı içeriğe erişim verilmez. Geçersiz veya süresi dolmuş kodda Türkçe hata ve tekrar deneme sunulur. Kod doğrulanırken bekleme gösterilir ve aynı işlem yeniden başlatılamaz. Geçerli kod oturumu açar.
- [x] AC-4 — Oturumsuz kullanıcı Envanter ekranını doğrudan açtığında giriş ekranını görür. Oturumu olan fakat envanter izni bulunmayan kullanıcı Türkçe erişim reddi görür. Her iki durumda sunucu korumalı içeriği vermez.
- [x] AC-5 — İki kurumun yetkili hesaplarının her biri yalnız kendi kurumuna ayrılmış sentetik içeriği görür. Geçerli oturumla diğer kurumun korumalı içeriğinin istenmesi reddedilir. İstekten gelen bir kurum seçimi oturum kapsamını değiştirmez.
- [x] AC-6 — 30 dakika hareketsiz kalan oturum korumalı erişime izin vermez. Kullanıcı giriş ekranına yönlendirilir ve “Oturumunuz sona erdi. Yeniden giriş yapın.” mesajını görür.
- [x] AC-7 — Düzenli olarak kullanılan oturum dahi başlangıcından 12 saat sonra korumalı erişime izin vermez. Kullanıcı giriş ekranına yönlendirilir ve “Oturumunuz sona erdi. Yeniden giriş yapın.” mesajını görür.
- [x] AC-8 — Çıkış yapan kullanıcı giriş ekranına döner. Önceki oturum tekrar korumalı erişim sağlamaz. Tarayıcıda geri dönüldüğünde korumalı içerik görünmez.
- [x] AC-9 — Kullanıcı giriş, doğrulama ve çıkış akışını yalnız klavyeyle tamamlar. Odak görünürdür, alan etiketleri ve ilgili hata metinleri erişilebilir biçimde okunur ve kontrast WCAG 2.2 AA eşiğini sağlar.
- [x] AC-10 — Bir hesabın toplam beş başarısız parola veya TOTP gönderimi, geçerli bilgilerle bile 15 dakika boyunca girişe izin vermez. Ayrıcalıklı hesapta doğru parolanın ardından başarısız TOTP gönderilmesi önceki başarısızlıkları korur. Tamamlanmış başarılı giriş veya kilit süresinin bitmesi sonrasında hesabın yeniden kilitlenmesi için beş yeni başarısız gönderim gerekir.

## Definition of Done

- [x] Every acceptance criterion mapped to proof (test or reproducible observation)
- [x] `scripts/check` green
- [x] Independent review done; real findings fixed, noise rejected with written rationale, deferred ones in `specs/backlog.md`
- [x] Docs / ADRs updated if behavior or architecture changed
- [x] Spec moved to `specs/done/` (it becomes immutable there)

## Scorecard (fill at ship — honest numbers make the process improvable)

| Metric | Value |
|---|---|
| Spec revisions | 0 (onaydan sonra) |
| Fix rounds | 2 |
| Review findings: real / noise / deferred | 5 / 0 / 0 (benzersiz bulgular) |
| Regressions introduced | 0 (tespit edilen) |
| Bugs escaped to production | 0 (yalıtılmış sentetik deneme) |
