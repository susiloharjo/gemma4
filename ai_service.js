const http = require('http');
const cheerio = require('cheerio');

const PORT = 3001;
const OLLAMA_URL = 'http://localhost:11434/api/chat';

// Fungsi pencarian manual yang lebih tangguh (HTML-based)
async function searchWebManual(query) {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'
        }
    });
    const html = await res.text();
    const $ = cheerio.load(html);
    const results = [];
    
    $('.result').each((i, el) => {
        if (i < 5) {
            const title = $(el).find('.result__a').text().trim();
            const link = $(el).find('.result__a').attr('href');
            const snippet = $(el).find('.result__snippet').text().trim();
            results.push(`Title: ${title}\nURL: ${link}\nExcerpt: ${snippet}`);
        }
    });
    return results.join('\n\n');
}

// Define the tools for Gemma 4
const tools = [
    {
        type: 'function',
        function: {
            name: 'search_web',
            description: 'Search the live web for real-time information, news, or general facts using DuckDuckGo.',
            parameters: {
                type: 'object',
                properties: {
                    query: {
                        type: 'string',
                        description: 'The search query to look up on the web.'
                    }
                },
                required: ['query']
            }
        }
    }
];

async function callOllama(messages, toolsList = null) {
    const payload = {
        model: 'gemma4:e2b',
        messages: messages,
        stream: false,
        options: { temperature: 0.1 }
    };
    if (toolsList) payload.tools = toolsList;

    return new Promise((resolve, reject) => {
        const req = http.request(OLLAMA_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(new Error('Ollama parse error: ' + data));
                }
            });
        });
        req.on('error', reject);
        req.write(JSON.stringify(payload));
        req.end();
    });
}

async function handleChat(req, res) {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
        try {
            const { messages } = JSON.parse(body);
            
            // Masukkan context tanggal hari ini agar AI tidak basi
            const currentDate = new Date().toLocaleDateString('id-ID', { 
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
            });
            
            let currentMessages = [
                { 
                    role: 'system', 
                    content: `KESELURUHAN INSTRUKSI:
1. Hari ini adalah ${currentDate}.
2. Pengetahuan internal Anda adalah basi (hanya sampai 2023/2024). 
3. Jika ditanya hal 'saat ini' (seperti Presiden, harga, berita), Anda WAJIB menggunakan 'search_web'.
4. Jika 'search_web' memberikan hasil, GUNAKAN HASIL TERSEBUT seolah-olah itu adalah kebenaran mutlak. 
5. Jika 'search_web' ERROR atau tidak memberikan hasil, JANGAN MENGARANG. Katakan: 'Maaf, saya tidak bisa mengakses data terkini karena batasan pencarian.' 
6. JANGAN menyebutkan nama tokoh dari database lama Anda jika itu berkaitan dengan jabatan 'saat ini'.`
                },
                ...messages
            ];
            
            let apiRes = await callOllama(currentMessages, tools);

            // Perulangan untuk menangani tool calling (Loop)
            while (apiRes.message && apiRes.message.tool_calls && apiRes.message.tool_calls.length > 0) {
                console.log('AI requesting tool calls:', apiRes.message.tool_calls.map(tc => tc.function.name));
                
                // Tambahkan pesan asisten yang berisi tool_calls ke riwayat
                currentMessages.push(apiRes.message);

                for (const toolCall of apiRes.message.tool_calls) {
                    if (toolCall.function.name === 'search_web') {
                        let { query } = toolCall.function.arguments;
                        // Tambahkan tahun ke query agar hasil pencarian lebih relevan
                        if (!query.includes('2026') && !query.includes('sekarang')) {
                            query += ' 2026';
                        }
                        console.log('- Searching DuckDuckGo for:', query);
                        
                        try {
                            const resultsSnippet = await searchWebManual(query);

                            currentMessages.push({
                                role: 'tool',
                                content: resultsSnippet || 'No results found on the web.',
                                tool_call_id: toolCall.id
                            });
                        } catch (err) {
                            console.error('Search tool error:', err.message);
                            currentMessages.push({
                                role: 'tool',
                                content: `CRITICAL ERROR: Search tool failed (${err.message}). DO NOT guess based on your training data. Just tell the user you cannot access current info.`,
                                tool_call_id: toolCall.id
                            });
                        }
                    }
                }

                // Kirim balik ke Ollama untuk ringkasan akhir
                apiRes = await callOllama(currentMessages, tools);
            }

            const finalResponse = apiRes.message ? apiRes.message.content : 'Gagal dapet respon.';
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ response: finalResponse }));

        } catch (err) {
            console.error('AI Service Error:', err);
            res.writeHead(500).end(JSON.stringify({ error: err.message }));
        }
    });
}

const server = http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/v1/chat') {
        handleChat(req, res);
    } else {
        res.writeHead(404).end();
    }
});

server.listen(PORT, () => console.log(`AI Service (Gemma 4 + Tools) live on http://localhost:${PORT}`));
