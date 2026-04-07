# Gemma 4 Agentic Chat (Ollama + DuckDuckGo)

Proyek ini telah direfaktor menjadi arsitektur multi-layanan untuk mendukung **Tool Calling** (Pencarian Web melalui DuckDuckGo) menggunakan model lokal **Gemma 4 (Effective 2B)**.

## Arsitektur
- **Web Service** (Port 3000): Melayani antarmuka chat minimalis gaya GitHub dan meneruskan pesan ke AI Service.
- **AI Service** (Port 3001): Menangani logika LLM, mendefinisikan *tools*, dan mengelola *tool-calling loop* dengan Ollama & DuckDuckGo.

## Persiapan
1.  **Instal Ollama**: Pastikan Ollama sudah terinstal dan berjalan (`ollama serve`).
2.  **Pull Model**:
    ```bash
    ollama pull gemma4:e2b
    ```
3.  **Instal Dependensi**:
    ```bash
    npm install
    ```

## Cara Menjalankan
Proyek ini membutuhkan dua layanan yang berjalan secara bersamaan. Buka dua terminal terpisah:

**Terminal 1 (AI Service):**
```bash
node ai_service.js
```

**Terminal 2 (Web Service):**
```bash
node web_service.js
```

Akses aplikasi melalui browser di: **[http://localhost:3000](http://localhost:3000)**

## Fitur
- **Minimalist GitHub UI**: Tampilan bersih, hitam-putih, dengan riwayat percakapan.
- **Web Search**: Gemma 4 dapat mencari informasi terbaru di internet melalui DuckDuckGo secara otomatis jika diperlukan.
- **Vision Support**: Tetap mendukung analisis gambar (Multimodal).
- **Tool Calling Loop**: Menangani perulangan *request-response* antara model dan fungsi eksternal secara transparan.