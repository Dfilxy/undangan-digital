# Vow Studio

Aplikasi undangan pernikahan lokal untuk Laragon. MySQL menyimpan akun superadmin, undangan, dan pengaturan musik. Audio disimpan di luar web root dan hanya dapat diakses lewat aplikasi.

## Jalankan di Laragon

1. Nyalakan **MySQL** Laragon di port 3306.
2. Dari folder proyek, jalankan `npm ci`, `npm run setup:mysql`, dan `npm run build`. Bootstrap memakai akun root MySQL lokal untuk membuat database `vow_studio` dan pengguna aplikasi dengan akses terbatas pada database itu. Bila root memakai kata sandi, atur `VOW_MYSQL_SETUP_PASSWORD` pada sesi terminal sebelum menjalankan bootstrap.
3. Dari PowerShell di folder proyek, jalankan `./laragon/start.ps1`. Skrip ini menyalakan Next.js dan Apache Laragon untuk Vow Studio.
4. Buka `http://[::1]:8000/masuk`. Akun awal menggunakan email `admin@vowstudio.test`. Kata sandi acak pertama ada di `C:/laragon/data/vow-studio/admin-login.txt`. Bootstrap tidak mereset akun yang sudah ada.

Apache memakai alamat IPv6 lokal karena port 8000 IPv4 dapat dipakai proses PHP. Next.js mendengarkan di port internal 8001. MySQL dan Apache tidak perlu diterbitkan ke internet. Direktori data privat menampung konfigurasi koneksi, audio lokal, dan log. Cadangkan database `vow_studio` dan folder `wedding-music` agar undangan tetap bisa memutar audio setelah pemulihan.

## Kelola musik

- Buka **Pustaka musik** atau **Pustaka media** untuk mengunggah MP3, WAV, M4A, atau OGG hingga 15 MB. Aplikasi memeriksa isi berkas dan membaca durasi sebelum menyimpannya. URL audio langsung harus menggunakan HTTPS.
- Di editor, buka **Musik latar** untuk memilih lagu atau mengunggah lagu baru. Atur volume, posisi, waktu mulai, pengulangan, dan fade. Gunakan pratinjau untuk menguji **Buka Undangan**. Konten dan pengaturan disimpan dalam satu transaksi.
- Agar lagu berubah di satu undangan, pilih sumber lain di editornya. Agar sumber berubah di semua undangan yang memakai lagu tersebut, gunakan **Sunting / ganti** di pustaka. Lagu yang masih dirujuk tidak bisa dihapus.
- URL audio publik hanya melayani undangan yang diterbitkan. Aplikasi mendukung permintaan byte range untuk pencarian posisi putar. Kualitas pemutaran URL eksternal mengikuti host dan dukungan codec peramban. Untuk kontrol gain Web Audio di iOS, gunakan unggahan lokal.

## Pengujian

Jalankan `npm run lint`, `npm run typecheck`, `npm test`, dan `npm run build`. Pengujian browser memerlukan aplikasi Laragon aktif dan akun dari bootstrap. Atur `VOW_CHROME_PATH` ke lokasi Chrome atau Edge, lalu jalankan `npm run test:browser`. Tes membuat undangan dan lagu dengan identitas acak, memeriksa pemutaran serta privasi draf, lalu menghapus data ujinya.

Folder `supabase/` berisi skema historis. Aplikasi lokal memakai `mysql/schema.sql`.
