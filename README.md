# Gemma 4 Vision Test App

Aplikasi web sederhana untuk menguji kemampuan pembacaan gambar (Vision) menggunakan model lokal **Gemma 4 (Effective 2B)** melalui Ollama.

## Prasyarat
- **Node.js** terinstall di komputer Anda.
- **Ollama** terinstall dan sedang berjalan.

## Langkah Instalasi & Penggunaan

### 1. Install Ollama
Jika belum memiliki Ollama, unduh dan install dari situs resminya:
[https://ollama.com/download](https://ollama.com/download)

### 2. Download Model Gemma 4
Buka terminal Anda dan jalankan perintah berikut untuk mengunduh model Gemma 4 varian Effective 2B:
```bash
ollama pull gemma4:e2b
```

### 3. Jalankan Aplikasi
Masuk ke direktori proyek ini, lalu jalankan server Node.js:
```bash
node simple_vision.js
```

### 4. Buka di Browser
Akses aplikasi melalui alamat berikut di browser Anda:
**[http://localhost:3000](http://localhost:3000)**

## Fitur
- **Upload Gambar**: Mendukung format JPG, PNG, dan WebP.
- **Pratinjau Instant**: Melihat gambar sebelum dianalisis.
- **Analisis Multimodal**: Menggunakan format *Structured Content* dan token `<|image|>` yang dioptimalkan untuk arsitektur Gemma 4.
- **Proxy Node.js**: Menangani masalah CORS secara otomatis agar Anda tidak perlu mengonfigurasi `OLLAMA_ORIGINS`.

---
documentation:
 - https://ai.google.dev/gemma/docs
 - https://ai.google.dev/gemma/docs/core/prompt-formatting-gemma4
 - https://ai.google.dev/gemma/docs/capabilities/vision/image