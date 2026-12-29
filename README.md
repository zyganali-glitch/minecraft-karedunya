# ⛏️ MİNECRAFT (2048×2048 Dev Streaming Kare Dünya)

## 🌐 Canlı Link (PC Kapalıyken Bile 7/24 Açık!)
- **GitHub Pages:** https://zyganali-glitch.github.io/minecraft-karedunya/
- **Çoklu Oyna (Davetiye Usulü):** Ana menüden **`🌐 Çoklu Oyna (Davet Linki / Oda)`** seç → **`Oda Kur`** diyerek çıkan 6 haneli kodu veya `?oda=KOD` linkini arkadaşlarına gönder! (Şifresiz, ücretsiz, arkadaşının boyalı `Steve`'ini canlı gör ve birlikte blok kır/koy!)

Bilgisayarda oynanan, tek oyunculuda **%100 çevrimdışı** çalışan WebGL 3D kare dünya oyunu!

## Kalıcı Başlatma (İstediğin Zaman, İnternetsiz!)

1. **Tek Tıkla Başlat:** `MINECRAFT_BASLAT.bat` dosyasına çift tıkla (`PARKUR GAMES` veya `MİNECRAFT` klasörü içinde).
   - Node.js yüklüyse sıfır bağımlılıklı yerel sunucuyu (`MINECRAFT_SUNUCU.mjs`) açıp tarayıcıda `http://127.0.0.1:4175/M%C4%B0NECRAFT/index.html` adresini başlatır (kayıtlı dünyaların ve Steve tasarımın korunur).
   - Node.js yoksa doğrudan `index.html` dosyasını tarayıcıda açar.
2. **Direkt Dosya Açma:** `MİNECRAFT/index.html` dosyasını Chrome / Edge / Firefox'a sürükleyip bırakabilirsin.

## Öne Çıkan Özellikler

- **Dev Harita (`2048 × 2048` / `±1024` blok ileri!):** Dinamik chunk streaming ile Kuzey/Güney/Doğu/Batı her yöne **1024 blok ileri** keşif! Uzaktaki chunklar otomatik yönetildiği için kasmadan oynanır.
- **4 Biyom:** **Ova (Köy)**, **Orman**, **Çöl** (kaktüs & kumtaşı), **Karlı Dağlar** (kar, buz, ladin ağaçları) + **Netherie (±1024)**.
- **Gerçek Minecraft 36-Slot Envanter (`E`):**
  - Classic taş-gri görünüm, **27 çanta + 9 hotbar = 36 slot**, **4 zırh slotu**, canlı Steve önizleme, **Çöp** butonu.
  - **Sol tık:** Taşı / bırak / birleştir / takas et.
  - **Sağ tık:** Yarısını al / **1 adet** bırak.
  - **Shift + tık:** Zırhı anında giy veya Hotbar ↔ Çanta aktar.
  - **Yaratıcı Modda:** Arama kutulu + kategorili **TÜM bloklar ve eşyalar**.
- **1. Şahıs Steve Eli & Blok Kırma Parçacıkları:** Elindeki blok/balta/kılıç yürürken ve kırarken sallanır, kırılan bloklardan parçacıklar sıçrar, gökyüzünde beyaz kare **bulutlar** akar!
- **Köy, Sandık, Fıçı, Mutfak, Bilgisayar (`MİNECRAFT-OS`):** Bilgisayardan tek tıkla **Köye Dön (0, 0)**, **+500 Blok İleri**, **+1000 Blok İleri**, gündüz/gece ayarı, Netherie geçişi ve Steve Boyama açılır.
- **4 Odunla Çalışma Masası, 5 dk Gece Döngüsü & Canavarlar:** Creeper, Zombi, Örümcek, İskelet.
- **Steve Boyama Stüdyosu (`T`):** Karakterin tüm parçalarını piksel piksel boya, `F5` ile 3. şahısta gör!

## Kontroller

`W A S D` hareket • `Ctrl` / çift `W` hızlı koşu (Sprint) • Fare bakış/sürükle • `Space` zıpla (Yaratıcıda çift `Space` = Uçuş) • `Sol Tık` kır/saldır • `Sağ Tık` koy/aç/ye/portal yak • `Q` eşya at • `1–9` hotbar • `E` 36-slot envanter • `T` Steve boya • `F5` 3. şahıs • `Esc` duraklat.

## Testler

```bash
node --test "MİNECRAFT/tests/verify-minecraft.mjs"
```
