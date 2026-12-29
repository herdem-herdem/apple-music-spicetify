# Melodia

[Türkçe](#türkçe) · [English](#english)

## Türkçe

Spotify masaüstü uygulaması için Apple Music tarzı bir [Spicetify](https://spicetify.app) teması. Koyu ve açık modu var.

- Solda tam yükseklikte kenar çubuğu: arama, kitaplık ve sade çalma listeleri
- Üstte oynatıcı araç çubuğu: solda tuşlar, ortada kapaklı ekran, sağda ses, sözler ve sıra
- Sözler ekranında kapaktan üretilen, yavaşça dönen bulanık arka plan
- Büyük kapaklı albüm ve çalma listesi başlıkları, kırmızı "Çal" düğmesi
- Arayüze eklenen metinler Türkçe, İngilizce, Almanca, Fransızca ve İspanyolca

### Gerekenler

- Kurulu ve çalışan [Spicetify](https://spicetify.app/docs/getting-started)
- Spotify 1.3.14 (macOS) üzerinde denendi. Windows ve Linux'ta denenmedi.
- Spotify güncellemeleri temayı bozabilir.

### Kurulum

Depoyu indir, klasörün içinde aşağıdaki komutu çalıştır. Betik temayı kopyalar, ayarları yapar ve Spicetify'ı uygular. Bu sırada Spotify yeniden başlayabilir.

macOS / Linux:

```bash
./install.sh
```

Windows (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Hiçbir şeyi değiştirmeden ne yapılacağını görmek için macOS / Linux'ta `DRY_RUN=1 ./install.sh` kullan. Windows'ta önce `$env:DRY_RUN = '1'` yaz; gerçek kurulumdan önce `Remove-Item Env:DRY_RUN` ile kaldır.

### Elle kurulum

1. `spicetify path userdata` komutunun gösterdiği klasörü aç.
2. `Melodia` klasörünü oradaki `Themes` klasörüne kopyala.
3. Şunları çalıştır:

```bash
spicetify config current_theme Melodia color_scheme dark inject_css 1 replace_colors 1 inject_theme_js 1
spicetify apply
```

Spicetify'ı ilk kez kullanıyorsan son komut yerine `spicetify backup apply` çalıştır.

### Açık mod

```bash
spicetify config color_scheme light
spicetify apply
```

Koyu moda dönmek için `light` yerine `dark` yaz.

### Spotify güncellendikten sonra

```bash
spicetify backup apply
```

İşe yaramazsa:

```bash
spicetify restore backup apply
```

### Kaldırma

Spicetify Marketplace kullanıyorsan:

```bash
spicetify config current_theme marketplace color_scheme "" && spicetify apply
```

Spotify'ı tamamen özgün haline döndürmek için:

```bash
spicetify restore
```

### Not

Bu resmi olmayan bir hayran projesidir. Apple veya Spotify ile bağlantısı yoktur. Simgeler bu tema için çizildi; Apple'a ait logo, yazı tipi veya görsel içermez. Lisans: [MIT](LICENSE).

---

## English

An Apple Music–style [Spicetify](https://spicetify.app) theme for the Spotify desktop app, with dark and light modes.

- Full-height sidebar with search, library and a compact playlist list
- Player toolbar at the top: controls on the left, a display with cover art in the middle, volume, lyrics and queue on the right
- Lyrics view with a slowly rotating blurred background made from the cover art
- Album and playlist headers with large covers and a red "Play" button
- Text added by the theme is available in Turkish, English, German, French and Spanish

### Requirements

- A working [Spicetify](https://spicetify.app/docs/getting-started) installation
- Tested on Spotify 1.3.14 (macOS). Not tested on Windows or Linux.
- Spotify updates can break the theme.

### Install

Download the repository and run the command below inside its folder. The script copies the theme, sets the configuration and applies Spicetify. Spotify may restart while it runs.

macOS / Linux:

```bash
./install.sh
```

Windows (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

To see what would happen without changing anything, use `DRY_RUN=1 ./install.sh` on macOS / Linux. On Windows, run `$env:DRY_RUN = '1'` first, then clear it with `Remove-Item Env:DRY_RUN` before the real install.

### Manual install

1. Open the folder printed by `spicetify path userdata`.
2. Copy the `Melodia` folder into the `Themes` folder there.
3. Run:

```bash
spicetify config current_theme Melodia color_scheme dark inject_css 1 replace_colors 1 inject_theme_js 1
spicetify apply
```

If this is your first time using Spicetify, run `spicetify backup apply` instead of the last command.

### Light mode

```bash
spicetify config color_scheme light
spicetify apply
```

Use `dark` instead of `light` to switch back.

### After a Spotify update

```bash
spicetify backup apply
```

If that does not work:

```bash
spicetify restore backup apply
```

### Uninstall

If you use Spicetify Marketplace:

```bash
spicetify config current_theme marketplace color_scheme "" && spicetify apply
```

To return Spotify to its original state:

```bash
spicetify restore
```

### Disclaimer

This is an unofficial fan project, not affiliated with Apple or Spotify. The icons were drawn for this theme; it contains no Apple logos, fonts or assets. License: [MIT](LICENSE).
