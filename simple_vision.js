const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const OLLAMA_URL = 'http://localhost:11434/api/generate';

const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Simple Gemma Vision Test</title>
    <style>
        body { font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; line-height: 1.6; background: #f4f4f9; color: #333; }
        .card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h2 { margin-top: 0; color: #444; }
        input, button { display: block; width: 100%; margin: 15px 0; padding: 10px; border-radius: 4px; border: 1px solid #ddd; }
        button { background: #007bff; color: white; border: none; cursor: pointer; font-weight: bold; position: relative; }
        button:disabled { background: #ccc; cursor: not-allowed; }
        button:hover:not(:disabled) { background: #0056b3; }
        #preview { max-width: 100%; display: none; margin: 15px 0; border-radius: 4px; border: 1px solid #ddd; }
        #output { background: #eee; padding: 15px; border-radius: 4px; white-space: pre-wrap; min-height: 50px; border-left: 4px solid #007bff; }
        .loading-container { display: flex; align-items: center; gap: 10px; color: #666; font-style: italic; }
        .spinner {
            width: 20px;
            height: 20px;
            border: 3px solid rgba(0,0,0,.1);
            border-top-color: #007bff;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
    </style>
</head>
<body>
    <div class="card">
        <h2>Gemma 4 Vision Test</h2>
        <p style="font-size: 0.9em; color: #666;">Pilih gambar untuk dianalisis oleh model lokal.</p>
        <input type="file" id="fileInput" accept="image/*">
        <img id="preview">
        <button id="btn">Analyze Image</button>
        <div id="output">Hasil akan muncul di sini...</div>
    </div>

    <script>
        const fileInput = document.getElementById('fileInput');
        const preview = document.getElementById('preview');
        const btn = document.getElementById('btn');
        const output = document.getElementById('output');

        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (re) => {
                    preview.src = re.target.result;
                    preview.style.display = 'block';
                };
                reader.readAsDataURL(file);
                output.innerText = 'Gambar siap! Klik Analyze.';
            }
        });

        btn.addEventListener('click', async () => {
            const file = fileInput.files[0];
            if (!file) return alert('Pilih gambar dulu!');

            output.innerHTML = '<div class="loading-container"><div class="spinner"></div><span>Gemma lagi mikir (bisa 10-30 detik)...</span></div>';
            btn.disabled = true;

            const reader = new FileReader();
            reader.onload = async (e) => {
                const base64Data = e.target.result.split(',')[1];
                
                try {
                    const resp = await fetch('/analyze', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            image: base64Data,
                            model: 'gemma4:e2b' 
                        })
                    });
                    const data = await resp.json();
                    
                    if (data.error) {
                        output.innerHTML = '<b style="color:red">Error:</b> ' + data.error;
                    } else {
                        output.innerText = data.response || 'Gagal dapet respon.';
                    }
                } catch (err) {
                    output.innerHTML = '<b style="color:red">Sistem Error:</b> ' + err.message;
                } finally {
                    btn.disabled = false;
                }
            };
            reader.readAsDataURL(file);
        });
    </script>
</body>
</html>
`;

const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
    } else if (req.method === 'POST' && req.url === '/analyze') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', async () => {
            try {
                const { image, model } = JSON.parse(body);
                
                // Menggunakan endpoint /api/chat yang lebih modern untuk Gemma 4
                const CHAT_URL = 'http://localhost:11434/api/chat';
                
                const ollamaReq = http.request(CHAT_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                }, (ollamaRes) => {
                    let ollamaData = '';
                    ollamaRes.on('data', d => { ollamaData += d; });
                    ollamaRes.on('end', () => {
                        try {
                            const json = JSON.parse(ollamaData);
                            // Respon dari /api/chat ada di message.content
                            const finalResponse = json.message ? json.message.content : 'Gagal dapet respon.';
                            res.writeHead(200, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ response: finalResponse }));
                        } catch (e) {
                            res.writeHead(500);
                            res.end(JSON.stringify({ error: 'JSON Parse Error: ' + ollamaData }));
                        }
                    });
                });

                // Mengikuti panduan Prompt Formatting Gemma 4 terbaru
                const payload = {
                    model: model,
                    messages: [
                        {
                            role: "user",
                            content: "Uraikan gambar berikut secara mendetail: <|image|>",
                            images: [image]
                        }
                    ],
                    stream: false,
                    options: {
                        temperature: 0.1, // Konsistensi tinggi
                        top_p: 0.9
                    }
                };

                ollamaReq.write(JSON.stringify(payload));
                ollamaReq.end();

            } catch (err) {
                res.writeHead(500);
                res.end(JSON.stringify({ error: err.message }));
            }
        });
    } else {
        res.writeHead(404);
        res.end();
    }
});

server.listen(PORT, () => {
    console.log(`Server jalan di http://localhost:${PORT}`);
});
