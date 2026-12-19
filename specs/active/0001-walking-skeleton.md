# Spec 0001 — IT Envanter v0.1.0 · İlk uçtan uca çalışan teknik altyapı

- Status: In progress
- Mode: strict
- Plan: `specs/plans/0001-plan.md`
- Self-critique: done

## Intent
BT ekibi yeni bir yerel kurulumun çalıştığını tarayıcıdan doğrulamak istiyor. Deneme kaydını oluşturabilmeli ve yeniden başlatma sonrasında aynı kaydı görebilmelidir. Boş sonuç ile hizmet kesintisini ayırt edebilmelidir. Gerçek envanter işlemleri sonraki sürümlere bırakılır.

## Requirements
- Belgelenmiş önkoşullarla temiz kurulum, çalıştırma, durdurma ve doğrulama tekrarlanabilmelidir.
- Ekip yalnızca sentetik veriyle denemeyi başlatabilmeli ve sonucu tanıyabilmelidir. Sayfa yenileme ve olağan yeniden başlatma kaydı korumalıdır.
- Her yerel ortamda sistem en fazla bir sentetik kayıt oluşturur. Serbest metin girişi kabul edilmez. Yinelenen istekler aynı kaydı döndürür.
- Başarısız okuma boş sonuç sayılamaz. Kullanıcı kesinti sonrasında tekrar deneyip gerçek durumu öğrenebilmelidir.
- Hızlı ve tam otomatik kontroller bağımsız çalıştırılabilmeli ve kendilerine ait geçici kaynakları temizlemelidir.
- Her otomatik doğrulama çalışması kendi geçici verilerini kullanır. Temizlik kullanıcının yerel deneme kaydına dokunmaz.

## User experience
- Flow: Kullanıcı yerel başlangıç ekranını açar, IT Envanter ve v0.1.0 bilgisini görür. Kayıt yoksa denemeyi başlatır. Başarılı sonuçta kaydı inceler. Yeniden açınca kayıt okunur.
- States: Tek Türkçe ekranda ilk okuma ve yazma sırasında bekleme, boş sonuç, başarılı kayıt, işlem hatası veya bağlantı kesintisi gösterilir. Hatada güvenli açıklama ve yeniden deneme sunulur.
- Design reference: [IT Envanter v1.0, Aralık 2026, s. 3–4](../../it-envanter-domain-brief.pdf#page=3) kurumsal görsel dil için referanstır. Deneme ekranının akışını ve durumlarını bu bölüm belirler.
- Accessibility: WCAG 2.2 AA kontrastı, klavye erişimi, görünür odak ve erişilebilir etiketler hedeflenir.
- Tüm ekran durumları 360, 768 ve 1440 CSS piksel genişliklerinde doğrulanır.

## Constraints & out of scope
- Sensitive area: Erişim sınırı ve varsayılan ret. Yalnız yalıtılmış yerel geliştirme ortamı kullanılabilir. İnternet ve diğer makinelerden erişim kapalıdır.
- Kullanıcı yönetimi, MFA, kurumsal yetkilendirme, gerçek çalışan veya cihaz verisi, zimmet, sayım, lisans, üretim dağıtımı ve pilot yük testleri kapsam dışıdır. Kurumsal kullanıma izin verilmez.
- Yalnız v0.1.0 için aynı makinedeki yalıtılmış sentetik denemeye oturum açmadan erişilebilir. İstisna kurumsal ortamda ve üretimde geçersizdir.

## Acceptance criteria
- [ ] AC-1 — Bağımsız doğrulayıcı yalnız belgelenen önkoşul ve talimatlarla temiz yerel kurulum yapar, ekranı açar ve IT Envanter ile v0.1.0 bilgilerini görür.
- [ ] AC-2 — İlk başarılı okumada kayıt yoksa Türkçe boş durum ve denemeyi başlatma seçeneği görünür.
- [ ] AC-3 — Okuma veya yazma sürerken bekleme göstergesi görünür ve aynı işlem ikinci kez başlatılamaz.
- [ ] AC-4 — İlk başarılı denemede sistem tek kayıt oluşturur. Tekrarlanan istekte, sayfa yenilendiğinde ve veri hizmeti dahil olağan yeniden başlatma sonrasında kayıt sayısı bir kalır. Görünen sentetik kayıt kimliği değişmez.
- [ ] AC-5 — Okuma kesintisinde veya yazma yanıtı kaybolduğunda boş sonuç veya sahte başarı gösterilmez. Teknik ayrıntı içermeyen Türkçe hata ve yeniden deneme görünür. Hizmet döndüğünde tekrar deneme kalıcı durumu gösterir. Yanıtı kaybolan yazma tamamlanmışsa aynı kayıt görünür ve ikinci kayıt oluşmaz.
- [ ] AC-6 — Ekranda serbest metin alanı bulunmaz. Serbest metin içeren geçersiz kayıt isteği reddedilir, açıklama güvenli ve Türkçedir, kalıcı veri değişmez.
- [ ] AC-7 — Yalıtılmış yerel ortamda aynı makineden oturumsuz okuma ve oluşturma mümkündür. Kurumsal ve üretim ortamlarında bu istisna uygulanmaz. Başka bir makineden deneme kaydını okuma ve oluşturma girişimleri başarısız olur. Yerel veri değişmez.
- [ ] AC-8 — Tüm durumlar PDF’nin kurumsal görsel diline uygun olarak 360, 768 ve 1440 CSS piksel genişliklerinde içerik kaybı olmadan görüntülenir. Etiketler erişilebilirdir, klavyeyle tüm eylemlere görünür odakla ulaşılır ve kontrast WCAG 2.2 AA koşullarını karşılar.
- [ ] AC-9 — Hızlı ve tam profiller çalıştırdıkları gerçek otomatik kontrolleri raporlar. Her profilde bir kontrolün kasıtlı başarısızlığı profilin başarısız sonucuna yansır.
- [ ] AC-10 — İki profil de başarı ve hata çıkışında başlattığı süreç, geçici servis ve test verilerini temizler. Kullanıcının mevcut deneme kaydı değişmez. Tekrar çalıştırma önceki test verisinden etkilenmez.

## Definition of Done
- [ ] Every acceptance criterion mapped to proof (test or reproducible observation)
- [ ] `scripts/check` green
- [ ] Independent review done; real findings fixed, noise rejected with written rationale, deferred ones in `specs/backlog.md`
- [ ] Docs / ADRs updated if behavior or architecture changed
- [ ] Spec moved to `specs/done/` (it becomes immutable there)

## Scorecard (fill at ship — honest numbers make the process improvable)
| Metric | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Review findings: real / noise / deferred | |
| Regressions introduced | |
| Bugs escaped to production | |
