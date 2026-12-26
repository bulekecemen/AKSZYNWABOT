# AKSZYN WhatsApp Bot (Baileys) — Versi Plugin

Bot WhatsApp pribadi **AKSZYN** dengan [`@whiskeysockets/baileys`](https://github.com/WhiskeySockets/Baileys) yang memakai arsitektur plugin. Setiap perintah ada di satu file, jadi gampang ditambah atau diubah.

Bot ini berisi **46 plugin bawaan** (buatan sendiri, format ESM) dan **1.355 plugin pindahan** dari bot referensi Itsuki Nakano v5 / Ourin MD (format lama, berjalan lewat lapisan kompatibilitas di `src/compat.js` dan folder `vendor/`). Total **1.401 perintah aktif**. Plugin bisa dimatikan atau diaktifkan lagi tanpa menghapus file lewat perintah `.plugin` (khusus owner).

> Baileys bukan produk resmi WhatsApp. Gunakan nomor terpisah untuk bot dan patuhi Ketentuan Layanan WhatsApp.

## Fitur

- 🧩 **Plugin otomatis** — semua file di `plugins/<kategori>/` dan `vendor/plugins/<kategori>/` dimuat saat bot jalan.
- 🔌 **Aktif/nonaktif plugin tanpa hapus file** — owner bisa mematikan plugin yang tidak dipakai atau berisiko lewat `.plugin off <nama>`, lalu menghidupkannya lagi dengan `.plugin on <nama>`. Status tersimpan di `database/plugins.json`.
- 📦 **Plugin pindahan lengkap** — 1.355 perintah dari 39 kategori bot referensi: AI, canvas, downloader, search, stalker, game, RPG, group, owner, tools, sticker, TTS, religi, store, dll. Lihat bagian "Plugin pindahan".
- 👥 **Manajemen grup** — tagall, hidetag, tag admin, promote/demote/kick, add, buka/tutup grup, link undangan, info grup.
- 🚪 **Welcome & goodbye** — pesan sambutan otomatis untuk member masuk/keluar.
- 🚫 **Anti-link** — hapus pesan berisi link dari non-admin (bot harus admin).
- 💤 **AFK** — status AFK dengan alasan dan durasi, otomatis memberi tahu yang men-tag.
- 💰 **Ekonomi & RPG** — daftar, profile, daily, transfer, top, kerja, mining, fishing, stamina, level, inventaris.
- 🎮 **Game** — tebak kata (302 soal), suit batu gunting kertas.
- 🎉 **Hiburan** — apakah, rate, cek khodam, jodoh, pilih.
- 🧰 **Utilitas** — base64, cek ID, hitung teks, epoch, JSON formatter, kalender, konversi satuan, zona waktu.
- 🛡️ **Anti-crash** — error di satu pesan tidak mematikan bot; database JSON tersimpan otomatis.

## Syarat

- Node.js 20 atau lebih baru
- `npm install` pertama kali mengunduh dependensi cukup besar (sharp, canvas, ffmpeg) — butuh internet dan ruang disk sekitar 500 MB

## Cara memakai

1. Pasang dependensi:

   ```bash
   npm install
   ```

2. Jalankan bot:

   ```bash
   npm start
   ```

3. Tautkan perangkat dengan salah satu cara berikut:

   **QR code (default)** — QR muncul di terminal. Di ponsel, buka WhatsApp → **Perangkat tertaut** → **Tautkan perangkat**, lalu scan QR tersebut.

   **Pairing code** — jalankan dengan nomor WhatsApp bot (kode negara, tanpa `+` atau spasi):

   ```bash
   PAIRING_NUMBER=6281234567890 npm start
   ```

   Bot akan menampilkan 8 karakter kode. Di ponsel, buka WhatsApp → **Perangkat tertaut** → **Tautkan dengan nomor telepon**, lalu masukkan kode tersebut.

   Kode pairing berlaku sekitar 1 menit dan harus dimasukkan segera. Bot meminta kode baru otomatis bila kode lama kedaluwarsa. Jika muncul `408 Connection was lost`, bot menyambung ulang sendiri dan menampilkan kode baru. Jika muncul `515 Stream Errored (restart required)`, berarti pairing diterima dan bot sedang menyambung ulang; tunggu sampai muncul `Bot terhubung`. Pastikan nomor di `PAIRING_NUMBER` aktif di WhatsApp dan sama dengan nomor yang dipakai saat memasukkan kode. Jangan jalankan dua bot sekaligus dengan sesi yang sama, karena bisa memicu `conflict` / `Connection replaced`.

Sesi tersimpan di folder `auth_info/`. Setelah berhasil tertaut, bot tersambung ulang sendiri saat dijalankan lagi. Jangan bagikan folder ini.

Jika nomor keluar dari perangkat tertaut, hapus folder `auth_info/` lalu jalankan bot lagi untuk pairing ulang.

## Menjalankan di Termux

Bot bisa dijalankan di HP Android lewat Termux.

1. Pasang Termux dari **F-Droid** (jangan dari Play Store), lalu buka.

2. Pasang paket dasar:

   ```bash
   pkg update && pkg upgrade -y
   pkg install -y git nodejs python make clang ffmpeg
   ```

3. Ambil bot dan pasang dependensi:

   ```bash
   git clone https://github.com/bulekecemen/AKSZYNWABOT.git
   cd AKSZYNWABOT
   npm install --legacy-peer-deps
   ```

   Proses ini besar (sekitar 800 MB) dan bisa lama.

4. Jalankan bot dengan nomor owner (ganti dengan nomormu, pakai kode negara tanpa `+`):

   ```bash
   OWNER_NUMBER=6281234567890 npm start
   ```

5. Tautkan perangkat lewat QR, atau pakai kode pairing:

   ```bash
   OWNER_NUMBER=6281234567890 PAIRING_NUMBER=6281234567890 npm start
   ```

   Lalu masukkan 8 karakter yang muncul di WhatsApp → **Perangkat tertaut** → **Tautkan dengan nomor telepon**.

6. Supaya bot tetap jalan saat layar HP mati, pakai tmux dan kunci wake:

   ```bash
   pkg install -y tmux
   termux-wake-lock
   tmux new -s bot
   ```

   Jalankan bot di dalam tmux. Keluar dengan `Ctrl+B` lalu `D`, kembali dengan `tmux attach -t bot`.

> Beberapa paket gambar/kanvas (`sharp`, `skia-canvas`) sering gagal dipasang di Android. Jika `npm install` gagal di bagian itu, jalankan `npm install --legacy-peer-deps --ignore-scripts`. Bot inti dan perintah teks tetap jalan, tetapi plugin sticker/canvas dan beberapa downloader bisa gagal. Pesan `[IMGTOPDF] sharp tidak ditemukan` saat start hanya peringatan dari plugin `imgtopdf`; bot tetap jalan. Matikan optimasi baterai untuk Termux agar proses tidak dibunuh sistem.

## Konfigurasi

Pengaturan utama ada di file [`config.js`](config.js) di folder utama. Isinya sama dengan file `config.js` bot referensi: `info`, `owner`, `session`, `bot`, `tqto`, `assets`, `mode`, `command`, `store`, `donasi`, `energi`, `sticker`, `saluran`, `groupProtection`, `features`, `registration`, `welcome`, `goodbye`, `premiumUsers`, `partnerUsers`, `bannedUsers`, `ui`, `messages`, `database`, `backup`, `scheduler`, `dev`, `pterodactyl`, `digitalocean`, `pakasir`, `jasaotp`, `geminiApiKey`, dan `APIkey`. Cukup edit file itu lalu jalankan `npm start`.

Bagian yang paling sering diubah:

```js
owner: {
  name: 'AKSZYN',
  number: ['6282343874881'],
},

session: {
  pairingNumber: '6282343874881',
  pairingCode: '',
  usePairingCode: true,
},

bot: { name: 'AKSZYN', ... },
command: { prefix: '.' },
APIkey: { vamx: '', ... },
```

- `owner.number` — nomor owner, boleh lebih dari satu.
- `session.usePairingCode` — `true` untuk kode pairing, `false` untuk QR code.
- `session.pairingNumber` — nomor WhatsApp bot (kode negara, tanpa `+` atau spasi).
- `session.pairingCode` — opsional, 8 huruf/angka. Kosongkan untuk kode acak dari WhatsApp.

Nilai di `config.js` juga dipakai plugin pindahan (`vendor/config.js` membaca nilai dari root). Environment variable di bawah ini tetap bisa dipakai dan menang atas isi `config.js` (berguna untuk Pterodactyl):

| Variable | Default | Fungsi |
| --- | --- | --- |
| `BOT_NAME` | `AKSZYN` | Nama bot di menu dan info |
| `PREFIX` | `.` | Awalan perintah (di Termux env `PREFIX` milik sistem diabaikan; pakai `BOT_PREFIX` bila perlu) |
| `BOT_PREFIX` | kosong | Awalan perintah, menang atas `PREFIX` |
| `OWNER_NUMBER` | kosong | Nomor owner, pisahkan dengan koma untuk lebih dari satu |
| `AUTH_DIR` | `auth_info` | Folder penyimpanan sesi |
| `PAIRING_NUMBER` | kosong | Nomor bot untuk mode pairing code |
| `PAIRING_CODE` | kosong | Kode pairing custom 8 karakter (opsional) |
| `OWNER_NAME` | `AKSZYN` | Nama owner untuk plugin pindahan |
| `TIMEZONE` | `Asia/Jakarta` | Zona waktu untuk jam, kalender, dan daily |
| `DATABASE_FILE` | `database/db.json` | Lokasi database JSON bawaan |
| `PLUGIN_STATE_FILE` | `database/plugins.json` | File daftar plugin yang dinonaktifkan |
| `LEGACY_DB_DIR` | `database/main` | Folder database plugin pindahan |
| `VAMX_API_KEY` | kosong | API key VamxAPI untuk 443 plugin pindahan |
| `GEMINI_API_KEY` | kosong | API key Google AI Studio (Gemini) |
| `GOOGLE_API_KEY` | kosong | API key Google (translator, dll) |
| `GROQ_API_KEY` | kosong | API key Groq (AI) |
| `LOLHUMAN_API_KEY`, `NEOXR_API_KEY`, `BETABOTZ_API_KEY` | kosong | API key layanan tambahan |
| `FISHAUDIO_API_KEY` | kosong | API key fish.audio (suara AI) |
| `YOUTUBE_API_KEY` | kosong | API key YouTube Data API |

Konfigurasi plugin pindahan lainnya (aset, panel, pembayaran) ada di `vendor/config.js` dan masih bisa diisi langsung di file itu. Pemilik nomor di `OWNER_NUMBER` juga dipakai plugin pindahan sebagai owner.

Contoh: `PREFIX=! BOT_NAME="Bot Toko" OWNER_NUMBER=6281234567890 npm start`

Owner (nomor di `OWNER_NUMBER`) tidak kena cooldown dan selalu dianggap admin di grup.

## Perintah bawaan

### 🏠 Utama
| Perintah | Fungsi |
| --- | --- |
| `.menu` | Daftar semua perintah |
| `.ping` | Cek kecepatan respons bot |
| `.info` | Info bot dan kondisi server |
| `.owner` | Kontak owner bot |
| `.plugin` | Cara pakai atur plugin (owner) |
| `.plugin list` | Daftar plugin yang nonaktif (owner) |
| `.plugin cari <kata>` | Cari plugin, lihat aktif atau nonaktif (owner) |
| `.plugin off <nama>` | Matikan plugin tanpa hapus file (owner) |
| `.plugin on <nama>` | Aktifkan lagi plugin yang dimatikan (owner) |

### 👥 Grup
| Perintah | Fungsi |
| --- | --- |
| `.tagall <pesan>` | Tag semua anggota (admin) |
| `.tagadmin [pesan]` | Tag semua admin |
| `.tagmember [pesan]` | Tag semua anggota biasa (admin) |
| `.hidetag <pesan>` | Tag semua tanpa menampilkan daftar tag (admin) |
| `.listadmin` | Daftar admin grup |
| `.groupinfo` | Info lengkap grup |
| `.linkgc` | Ambil link undangan (admin) |
| `.open` / `.close` | Buka / tutup grup (admin, bot admin) |
| `.promote @user` | Jadikan admin (admin, bot admin) |
| `.demote @user` | Cabut admin (admin, bot admin) |
| `.kick @user` | Keluarkan anggota (admin, bot admin) |
| `.add 628xxx` | Tambah nomor ke grup (admin, bot admin) |
| `.welcome on\|off\|set <teks>` | Atur pesan sambutan |
| `.goodbye on\|off\|set <teks>` | Atur pesan perpisahan |
| `.antilink on\|off` | Aktifkan anti-link |
| `.afk [--durasi] <alasan>` | Atur status AFK |
| `.afklist` | Daftar yang sedang AFK |

### 👤 Pengguna & RPG
| Perintah | Fungsi |
| --- | --- |
| `.daftar <nama>` | Daftar dan dapat bonus koin |
| `.profile [@user]` | Profil, level, koin, stamina, inventaris |
| `.daily` | Hadiah harian (sekali 24 jam) |
| `.transfer <jumlah> @user` | Kirim koin |
| `.top` | Papan peringkat koin |
| `.work` | Kerja cari koin |
| `.mining` | Tambang bijih dan permata |
| `.fishing` | Mancing ikan |

### 🎮 Game & 🎉 Hiburan
| Perintah | Fungsi |
| --- | --- |
| `.tebakkata` | Mulai soal tebak kata |
| `.jawab <jawaban>` | Jawab soal yang aktif |
| `.suit batu\|gunting\|kertas` | Suit lawan bot |
| `.apakah <pertanyaan>` | Tanya ya/tidak |
| `.rate <sesuatu>` | Minta rating |
| `.cekkhodam [nama/@user]` | Cek khodam |
| `.jodoh [@user]` | Hitung persen jodoh |
| `.pilih a \| b \| c` | Pilih salah satu |

### 🧰 Utilitas
| Perintah | Fungsi |
| --- | --- |
| `.base64 encode\|decode <teks>` | Encode/decode base64 |
| `.cekid [@user]` | Lihat JID chat, pengirim, target |
| `.count <teks>` | Statistik teks |
| `.epoch [angka/tanggal]` | Konversi Unix time |
| `.json <teks>` | Rapikan JSON |
| `.kalender [bulan] [tahun]` | Kalender bulanan |
| `.satuan <nilai> <dari> <ke>` | Konversi satuan |
| `.zona <kota>` | Waktu di kota lain |

## Menonaktifkan & mengaktifkan plugin

Owner bisa mematikan plugin yang tidak dipakai atau berisiko tanpa menghapus filenya. Ada dua cara.

**Cara 1 — dari WhatsApp (tanpa restart):**

- `.plugin list` — lihat plugin yang sedang nonaktif.
- `.plugin cari <kata>` — cari plugin berdasarkan nama, alias, kategori, atau path.
- `.plugin off <nama>` — matikan plugin. Contoh: `.plugin off eval` atau `.plugin off owner/eval`.
- `.plugin on <nama>` — hidupkan lagi. Contoh: `.plugin on eval`.

Nama yang diterima: nama perintah, alias, nama file, `kategori/nama`, atau path lengkap seperti `vendor/plugins/owner/eval.js`.

**Cara 2 — lewat file status:**

Edit `database/plugins.json` (atau file di `PLUGIN_STATE_FILE`), lalu restart bot:

```json
{
  "disabled": [
    "vendor/plugins/owner/eval.js",
    "plugins/main/menu.js"
  ]
}
```

Isi daftar boleh berupa path file (`vendor/plugins/owner/eval.js`, `owner/eval`, `eval`) atau nama perintah (`eval`).

Catatan:

- File plugin tidak pernah dihapus. Plugin yang dinonaktifkan tidak diimpor saat bot start, jadi lebih hemat memori dan kode berisiko tidak ikut jalan.
- Perintah `.plugin off` langsung mencabut perintah dari bot. Jika plugin punya timer atau listener yang sudah berjalan di latar, restart bot supaya benar-benar berhenti.
- Perintah `.plugin` sendiri khusus owner dan tidak bisa mematikan dirinya sendiri.
- Status tersimpan otomatis di `database/plugins.json`, jadi tetap berlaku setelah bot restart.
- Menu hanya menampilkan plugin yang aktif.

## Plugin pindahan

Semua 1.399 file plugin dari bot referensi ada di `vendor/plugins/` (kode aslinya utuh, format CommonJS). Yang aktif **1.355 plugin**.

- **44 plugin dilewati** karena nama perintahnya sama dengan plugin bawaan yang lebih rapi (mis. menu, ping, welcome, afk, tebakkata, daily, profile). Nama kembar tidak bisa dipakai dua kali.
- **0 gagal dimuat**, **0 gagal sintaks**.
- Dependensi pendukung sudah dipasang di `package.json`: sharp, @napi-rs/canvas, ffmpeg, jimp, archiver, sql.js, lowdb, ssh2, puppeteer-core, tesseract.js, dll.
- Paket `nakano`, `baileys`, dan `@itsliaaa/baileys` diarahkan ke `@whiskeysockets/baileys` lewat shim di `shims/`.

Kategori plugin pindahan: ai (103), anime (23), asupan (8), canvas (76), cek (48), clan (9), convert (20), download (43), downloader (4), ephoto (1), fun (30), game (70), group (99), info (25), islamic (1), jpm (9), main (16), maker (34), movie (12), nsfw (2), owner (215), panel (16), premium (3), primbon (8), pushkontak (6), quotes (1), random (16), religi (16), rpg (57), search (77), stalker (41), sticker (38), store (21), tools (167), tts (7), user (12), utility (4), vps (6).

### Yang perlu diatur untuk fitur pindahan

- **443 plugin** memakai API `vamxapi.my.id` (AI, canvas, downloader, tools, search). Isi `vendor/config.js` → `APIkey.vamx`.
- **64 plugin** memakai API key lain: `google`, `groq`, `lolhuman`, `betabotz`, `youtube` (di `vendor/config.js`), `geminiApiKey`, `pterodactyl`, `pakasir`, `jasaotp`.
- API key yang tadinya tertanam di bot referensi sudah dikosongkan. Isi dengan key milikmu sendiri.
- Sebagian fitur bergantung pada layanan pihak ketiga yang bisa berubah atau mati kapan saja. Ketersediaannya di luar kendali bot ini.

### Perbaikan yang dilakukan saat memindahkan

- `getUser` di database pindahan kini membuat user baru otomatis, supaya plugin RPG/gacha tidak error untuk anggota baru.
- Bug di plugin referensi: variabel `mentioned`/`percent` di 5 plugin `cek`, variabel `desc` di `cekkepribadian`, dan pengecekan `text` di `nglspam`.
- Bug variabel `shortUrl` yang tidak dideklarasikan di `sendngl` dan `spamngl`.
- `toggle-protection` membaca file yang salah (`config.js` di root); sekarang membaca `vendor/config.js`.
- Path require scraper di `src/scraper/` diperbaiki, dan data runtime (`src/tiktok/`, `src/data/`) disalin ke tempat yang dicari plugin lewat `process.cwd()`.
- Properti `m` yang kurang dilengkapi di `src/compat.js` (`messageTimestamp`, `mentions`, `quotedBody`, `quotedSender`, `mtype`, `isBaileys`, `replyDocument`).
- Method socket tambahan untuk plugin lama: `sendCodeitsuki`, `sendCodeBlockitsuki2`, `sendTableitsuki`, `sendDocumentRaw`, `sendFile`, `cekIDSaluran`.
- Log debug `INI COMMAND` di `canvas/fakeml.js` dihapus.
- Pemeriksaan statis 1.486 file JS: tidak ada lagi variabel yang dipakai tanpa deklarasi.

### Hasil uji

- Semua 1.399 file dimuat lewat loader asli: 1.355 aktif, 0 error.
- 524 plugin teks yang tidak butuh jaringan dipanggil satu per satu lewat handler asli dengan socket palsu: **522 berhasil**, 1 butuh URL aset yang belum diisi (`rules`), 1 melewati batas uji 4 detik (`tebakpikiran`).
- Bot menyala, database terbentuk, dan QR tampil.
- **Belum diuji**: fitur yang butuh jaringan, API key, media, kanvas, atau koneksi WhatsApp nyata (sekitar 830 plugin), serta pengiriman pesan ke WhatsApp sungguhan.

### Peringatan keamanan

- Perintah owner seperti `eval`, `exec`, `restart`, `stop`, `addplugin`, dan hapus file hanya bisa dipakai nomor di `OWNER_NUMBER`.
- Beberapa plugin memakai `child_process`, menghapus file, atau `process.exit` (65 file terdeteksi memakai proses anak, 89 file bisa menghapus file, 7 file bisa mematikan proses). Periksa dulu sebelum memberi akses owner ke orang lain.
- Folder `vendor/` berisi kode pihak ketiga apa adanya. Kredit aslinya ada di `vendor/CREDITS`.

Jalankan `npm run review` untuk melihat laporan lengkap: jumlah termuat, yang dilewati, pola berisiko, dan kebutuhan API key.

## Menjalankan di Pterodactyl

File egg ada di [`egg-whatsapp-bot.json`](egg-whatsapp-bot.json).

1. Buka **Admin Panel → Nests → Import Egg**, pilih `egg-whatsapp-bot.json`.
2. Buat server baru dengan nest/egg tersebut. Pilih image **Node.js 22** (disarankan) atau **Node.js 24**.
3. Isi variabel di halaman Startup server (semua opsional, sudah ada nilai di `config.js`):
   - `GIT_ADDRESS` — sudah terisi `https://github.com/bulekecemen/AKSZYNWABOT.git`.
   - `BRANCH` — sudah terisi `main`.
   - `OWNER_NUMBER`, `OWNER_NAME`, `PAIRING_NUMBER`, `PAIRING_CODE`, `PREFIX`, `BOT_NAME`.
   - `VAMX_API_KEY` dan API key lain bila perlu.
4. Jalankan **Reinstall Server**. Installer memasang `git`, `ffmpeg`, alat build, mengambil kode bot, lalu menjalankan `npm install --legacy-peer-deps`. Proses ini bisa 1–5 menit.
5. Start server. Console menampilkan kode pairing atau QR. Kalau muncul `Menghubungkan ke WhatsApp...`, server sudah berjalan.
6. Buka kode pairing di console, lalu di HP: WhatsApp → **Perangkat tertaut** → **Tautkan dengan nomor telepon**. Tunggu sampai muncul `✅ Bot terhubung`. Jika muncul `515 Stream Errored (restart required)`, tunggu saja; bot menyambung ulang sendiri.

Kalau repo bot privat, clone otomatis akan gagal. Upload file bot lewat **File Manager** (bisa berupa zip lalu extract), lalu jalankan **Reinstall Server** lagi.

Catatan egg:

- Installer butuh internet dan disk minimal 2 GB (dependensi sekitar 800 MB).
- RAM minimal 1 GB, lebih aman 2 GB karena 1.400 plugin dimuat saat start.
- Semua data ada di `/home/container`: sesi di `auth_info/`, database di `database/`. Jangan hapus folder itu saat bot sudah tertaut.
- Kalau muncul `conflict` / `device_removed` / sesi rusak: Stop server, hapus folder `auth_info` lewat File Manager, lalu Start lagi untuk pairing ulang.
- Hentikan server dengan tombol **Stop**; bot menerima `SIGINT`, menyimpan database, lalu keluar.
- `AUTO_UPDATE=1` menarik update git saat start bila folder server adalah repo git.
- `config.js` bisa diedit langsung lewat File Manager. Variabel di halaman Startup menang atas isi `config.js`.

## Menambah plugin

Buat file baru di folder kategori mana pun, misalnya `plugins/fun/halo.js`:

```js
export default {
  config: {
    name: 'halo',
    aliases: ['hai'],
    description: 'Sapa bot',
    usage: '.halo <nama>',
    cooldown: 3,
    groupOnly: false,
    adminOnly: false,
    botAdmin: false,
    ownerOnly: false,
  },
  async run(m) {
    return `Halo ${m.text || m.pushName || 'kak'}! 👋`
  },
}
```

`run(m)` boleh mengembalikan teks, objek pesan Baileys (misalnya `{ text, mentions }`), atau memanggil `m.reply(...)` sendiri.

Isi `m` yang tersedia:

| Properti | Fungsi |
| --- | --- |
| `m.sock`, `m.msg`, `m.key` | Socket Baileys dan pesan mentah |
| `m.jid`, `m.isGroup` | Chat saat ini |
| `m.sender`, `m.pushName`, `m.senderMention` | Pengirim (JID, nama, JID mention) |
| `m.args`, `m.text` | Argumen perintah |
| `m.mentionedJid`, `m.quoted`, `m.quotedText` | Mention dan pesan yang di-reply |
| `m.isOwner` | Apakah pengirim owner |
| `m.config`, `m.prefix`, `m.command` | Konfigurasi dan perintah aktif |
| `m.db` | Database: `getUser`, `getGroup`, `saveDatabase`, `addExp`, dll |
| `m.store` | Daftar semua plugin |
| `m.getGroupMetadata()` | Data grup (hanya di grup) |
| `m.reply(teks, { mentions })`, `m.react(emoji)` | Balas / react pesan |

Opsi `config`: `cooldown` (detik), `ownerOnly`, `groupOnly`, `privateOnly`, `adminOnly`, `botAdmin`, `hidden`.

## Struktur

```
index.js              Koneksi WhatsApp, QR / pairing code, event pesan & grup
config.js             Konfigurasi utama lengkap (sama dengan config.js bot referensi)
src/
  config.js           Konfigurasi dari environment
  handler.js          Baca pesan, cek izin & cooldown, jalankan plugin
  loader.js           Memuat plugin, baca/tulis status aktif-nonaktif (database/plugins.json)
  compat.js           Properti `m` dan method socket untuk plugin lama
  database.js         Database JSON (user, grup, level, stamina)
  afk.js              Simpan & cari status AFK
  scraper/            Scraper lama yang dipakai beberapa plugin pindahan
  group.js, target.js, group-events.js, utils.js   Helper bersama
plugins/
  main/ group/ user/ rpg/ game/ fun/ utility/
vendor/
  config.js           Konfigurasi plugin pindahan (API key, owner, aset)
  plugins/            1.399 file plugin lama (CommonJS)
  src/lib/            Library bot lama (database, game, helper)
  src/data/, data/    Data soal, quotes, doa, dll.
  CREDITS             Kredit penulis asli
shims/                Penghubung nama paket baileys lama ke @whiskeysockets/baileys
scripts/review.js     Laporan pemeriksaan semua plugin (npm run review)
egg-whatsapp-bot.json Egg Pterodactyl untuk bot ini
data/tebakkata.json   Bank soal tebakkata
src/tiktok/, src/data/ Data runtime yang dicari plugin lewat process.cwd()
```

## Kredit

Ide dan sebagian kode fitur diambil dari **Itsuki Nakano Bot / Ourin MD** (kreasi SeaPRST, Zann, dan tim) yang dikirim pemilik proyek. 45 plugin bawaan ditulis ulang dengan Baileys resmi. 1.355 plugin pindahan berjalan dari folder `vendor/` dengan kode aslinya; kredit lengkap ada di `vendor/CREDITS`.
