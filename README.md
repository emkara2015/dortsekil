# Kaan ve Zeynep — dört şekil etkinliği

`BASLAT.cmd` dosyasını açın veya `node server.cjs` çalıştırıp http://localhost:4173 adresini ziyaret edin. Node.js gerekir. Ayrıca `index.html` doğrudan açılabilir; medya ve ses desteği tarayıcıya bağlıdır.

Statik HTML5, CSS ve JavaScript. Çalışırken paket, internet bağlantısı veya dış kütüphane kullanmaz. `assets/final.mp4` kullanıcının birleştirdiği videonun kopyasıdır; kaynak video değiştirilmedi.

Oynatıcı tarayıcı penceresinin tamamını kaplar. Görüntü oranı korunur, şekiller kesilmez. Başlık, marka ve küçük üst durum etiketleri kaldırılmıştır. İnce çubukta baştan izle, oynat/duraklat, ilerleme, süre, ses aç/kapat ve destekleyen tarayıcılarda tam ekran kontrolleri vardır. Masaüstünde tek satır yaklaşık 52 pikseldir; telefonda dört çizim düğmesine yeterli alan bırakmak için iki sıkı sıra kullanılır. Göstergeye tıklama/sürükleme videoyu sarmaz. Çizim sırasında süre ilgili durakta sabittir. Çubuk fare/kalem hareketi, dokunma veya klavye gezinmesiyle görünür; 2,5 saniye etkileşim olmayınca gizlenir. Üzerinde gezinirken veya klavyeyle kontroller kullanılırken açık kalır. Gizli çubuk `inert` olduğu için görünmez düğmelere tıklanamaz/odaklanılamaz.

Çubuğun başında baştan izle ve oynat/duraklat düğmeleri vardır. Ayrı durdur düğmesi yoktur. Baştan izle sıfırdan oynatır. Çizim sırasında oynat kapalıdır; etkinlik atlanamaz. Her durağın “Tekrar çiz” düğmesi yalnızca o durağa ulaşıldıktan sonra açılır; bu hak aynı oturumda baştan izlense de korunur. Düğme o etkinliğe döner ve çizimini temizler. Ayrı yeniden çiz düğmesi ve büyük alt yönerge paneli yoktur; sesler ve ekran okuyucu bildirimleri devam eder. Sonraki etkinlikler sırayla açılır; henüz izlenmemiş durağa atlanamaz.

Duraklar, kılavuz geometrisi, bilgi maddeleri ve ses eşleştirmeleri `activities.js` içindedir:

| Şekil | Durak (sn) | Nesne |
|---|---:|---|
| Dikdörtgen | 14.500 | Defter kapağı |
| Kare | 29.400 | Atık kutusundaki levha |
| Üçgen | 39.400 | Uçurtmanın gövdesi |
| Daire | 54.400 | Saatin yüzü |

Video durunca tam o andan alınan gerçek kare gösterilir. `perspective.js` fotoğraftaki eğik kenarları/oval görünümü düzeltir; yeni görüntü üretilmez. Kullanıcı herhangi bir kenarın/noktanın üzerinden başlayabilir, iki yönde çizebilir ve yön değiştirebilir. El kaldırıldığında veya ekran döndürüldüğünde kısmi çizimler dahil tüm ilerleme korunur. Kestirmeler çizim sayılmaz. Duyurular çizimi bekletmez. `tracing.js` çokgenlerde kenar kapsamını, dairede açısal çevre kapsamını takip eder. Dairede köşe veya düz kenar saydırılmaz; ilerleme boyunca yuvarlak çevreyi takip etmeye yönelik mesajlar verilir.

Her çizim bitince ilgili nesne aynı ekran içinde küçülüp sola yerleşir; sağında o şeklin dört bilgi maddesi gösterilir. Telefonda nesne üstte, maddeler hemen altındadır; başka bir karta kaydırmak gerekmez. “Dinle” o şeklin Türkçe bilgi kaydını oynatır. “Devam et” sıradaki video bölümüne döner; dördüncü şeklin sonunda “Hikâyeyi bitir” kalan son kareleri oynatır. Her şeklin nesne kesimi ve boyutu ayrı ayarlanır.

Dört çizim tamamlanıp video sona erdiğinde aynı sıcak arka planda “Tebrikler! Etkinliğimizi tamamladın.” yazısı ve altında “Yeniden İzle” düğmesi görünür. Düğme videoyu baştan oynatır ve dört etkinliğin çizimlerini sıfırlar; duraklar yeniden sırayla açılır. İzlenen duraklara ait tekrar çizme hakkı oturum boyunca korunur.

Tamamlanan çizim önce büyük boyda yerinde kalır. İlk yönerge çizim sırasında kesilmez; yönerge ve tamamlama ses kaydı gerçekten bittikten sonra bilgi ekranına geçilir. Ses kapalıyken de en az 1,8 saniyelik bekleme vardır. Sıcak şeftali/sarı arka plan, yerel SVG güneş/bulut çizimleri, iri maddeler ve yeşil düğmeler bilgi ekranını oluşturur. Bu sürede “Tekrar çiz” veya “baştan izle” seçilirse bekleyen geçiş iptal edilir.

Sesli yönerge, dört kenar mesajı ve bilgi anlatımı `assets/audio` klasöründeki Türkçe MP3 dosyalarını kullanır. Sesler yerel Microsoft Tolga Türkçe sesiyle oluşturulmuştur. Cihazda Türkçe sistem sesi bulunması gerekmez. Yeni kenar tamamlanınca eski duyuru kesilip güncel duyuru başlar; çizim hiçbir zaman sesin bitmesini beklemez. Ses kapatılınca veya hikâyeye devam edilince kuyruk temizlenir. Ses dosyası oynatılamazsa tarayıcının SpeechSynthesis API'sine geçilir. Ses düğmesi videoyu ve anlatımı birlikte açar/kapatır. Bilgi anlatımı kullanıcı “Dinle” düğmesine bastığında başlar; yazılı maddeler tamamlanınca otomatik görünür.

Telefonda aynı Wi-Fi ağı üzerinden bilgisayarın yerel IP adresi ve `:4173` portuyla açılabilir. Windows güvenlik duvarı yerel ağ erişimini engelliyorsa izin verilmesi gerekebilir. Alternatif olarak klasörün tamamı herhangi bir statik web sunucusuna yüklenebilir.

Geliştirme kontrolleri: `npm install`, `npm test`, `npm run test:browser`.


GitHub Pages: yayın kaynağı `yeni` dalının kök klasörüdür. Bu statik uygulama Node sunucusu gerektirmez. `.nojekyll` dosyası doğrudan HTML/CSS/JavaScript yayını sağlar. Yalnızca güncel birleşik video depoya dahil edilir.
