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
    <title>Gemma 4 Minimal Chat</title>
    <style>
        * { box-sizing: border-box; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
            background-color: #ffffff;
            color: #24292f;
            margin: 0;
            display: flex;
            flex-direction: column;
            height: 100vh;
        }
        header {
            padding: 12px 24px;
            border-bottom: 1px solid #d0d7de;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #f6f8fa;
        }
        header h1 { font-size: 14px; margin: 0; font-weight: 600; }
        
        #chat-container {
            flex: 1;
            overflow-y: auto;
            padding: 24px;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }
        
        .message {
            max-width: 85%;
            padding: 12px 16px;
            border-radius: 6px;
            font-size: 14px;
            line-height: 1.5;
            position: relative;
            border: 1px solid #d0d7de;
        }
        .message.user {
            align-self: flex-end;
            background-color: #ffffff;
        }
        .message.assistant {
            align-self: flex-start;
            background-color: #f6f8fa;
        }
        .message-image {
            max-width: 100%;
            border-radius: 4px;
            margin-bottom: 8px;
            border: 1px solid #d0d7de;
        }
        
        #input-area {
            padding: 16px 24px;
            border-top: 1px solid #d0d7de;
            background: #ffffff;
        }
        .input-container {
            max-width: 800px;
            margin: 0 auto;
            display: flex;
            align-items: flex-end;
            gap: 12px;
            border: 1px solid #d0d7de;
            border-radius: 6px;
            padding: 8px;
            background: #ffffff;
        }
        .input-container:focus-within {
            border-color: #0969da;
            box-shadow: 0 0 0 3px rgba(9, 105, 218, 0.3);
        }
        
        textarea {
            flex: 1;
            border: none;
            outline: none;
            padding: 8px;
            font-family: inherit;
            font-size: 14px;
            resize: none;
            max-height: 200px;
            background: transparent;
        }
        
        .btn-icon {
            background: none;
            border: none;
            cursor: pointer;
            padding: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 6px;
            color: #57606a;
        }
        .btn-icon:hover { background: #f3f4f6; color: #24292f; }
        .btn-send { color: #0969da; }
        
        #image-preview-container {
            display: none;
            padding: 8px;
            background: #f6f8fa;
            border: 1px solid #d0d7de;
            border-radius: 6px;
            margin-bottom: 8px;
            position: relative;
            max-width: 100px;
        }
        #image-preview-container img { width: 100%; border-radius: 4px; }
        .remove-img {
            position: absolute;
            top: -8px;
            right: -8px;
            background: #cf222e;
            color: white;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            font-size: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            border: 2px solid white;
        }

        .spinner {
            display: inline-block;
            width: 16px;
            height: 16px;
            border: 2px solid rgba(0,0,0,.1);
            border-top-color: #0969da;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-right: 8px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        
        .status-msg { font-size: 12px; color: #57606a; margin-top: 8px; display: none; text-align: center; }
    </style>
</head>
<body>
    <header>
        <h1>Gemma 4 Test</h1>
        <div style="font-size: 11px; color: #57606a;">Ollama: gemma4:e2b</div>
    </header>

    <div id="chat-container">
        <div class="message assistant">
            Hello! I'm Gemma 4. You can send me text, upload an image, or both. How can I help you?
        </div>
    </div>

    <div id="input-area">
        <div id="image-preview-container">
            <span class="remove-img" id="removeImg">×</span>
            <img id="previewImg" src="">
        </div>
        <div class="input-container">
            <input type="file" id="fileInput" accept="image/*" style="display: none;">
            <button class="btn-icon" id="uploadBtn" title="Upload Image">
                <svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M4.502 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/><path d="M14.002 13a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8zM2.002 4a1 1 0 0 0-1 1v8l2.646-2.354a.5.5 0 0 1 .63-.062l2.66 1.773 3.347-4.183a.5.5 0 0 1 .742-.031l3.971 3.971V5a1 1 0 0 0-1-1h-10z"/></svg>
            </button>
            <textarea id="textInput" placeholder="Type a message..." rows="1"></textarea>
            <button class="btn-icon btn-send" id="sendBtn">
                <svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11zM6.636 10.07l2.761 4.338L14.13 2.576 6.636 10.07zm6.787-8.201L1.591 6.602l4.339 2.76 7.493-7.493z"/></svg>
            </button>
        </div>
        <div id="status" class="status-msg">
            <div class="spinner"></div> Gemma is thinking...
        </div>
    </div>

    <script>
        const chatContainer = document.getElementById('chat-container');
        const textInput = document.getElementById('textInput');
        const fileInput = document.getElementById('fileInput');
        const previewContainer = document.getElementById('image-preview-container');
        const previewImg = document.getElementById('previewImg');
        const uploadBtn = document.getElementById('uploadBtn');
        const sendBtn = document.getElementById('sendBtn');
        const status = document.getElementById('status');
        
        let currentImage = null;
        let history = []; 

        textInput.addEventListener('input', () => {
            textInput.style.height = 'auto';
            textInput.style.height = textInput.scrollHeight + 'px';
        });

        uploadBtn.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (re) => {
                    currentImage = re.target.result.split(',')[1];
                    previewImg.src = re.target.result;
                    previewContainer.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });

        document.getElementById('removeImg').addEventListener('click', () => {
            currentImage = null;
            fileInput.value = '';
            previewContainer.style.display = 'none';
        });

        function appendMessage(role, text, imageBase64 = null) {
            const msgDiv = document.createElement('div');
            msgDiv.className = 'message ' + role;
            
            if (imageBase64) {
                const img = document.createElement('img');
                img.src = 'data:image/png;base64,' + imageBase64;
                img.className = 'message-image';
                msgDiv.appendChild(img);
            }
            
            const textContent = document.createElement('div');
            textContent.innerText = text;
            msgDiv.appendChild(textContent);
            
            chatContainer.appendChild(msgDiv);
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        async function sendMessage() {
            const text = textInput.value.trim();
            if (!text && !currentImage) return;

            const userText = text || "Check this image.";
            appendMessage('user', userText, currentImage);
            
            const newMessage = { 
                role: 'user', 
                content: currentImage ? userText + " <|image|>" : userText 
            };
            if (currentImage) newMessage.images = [currentImage];
            history.push(newMessage);

            textInput.value = '';
            textInput.style.height = 'auto';
            currentImage = null;
            previewContainer.style.display = 'none';
            sendBtn.disabled = true;
            status.style.display = 'block';

            try {
                const resp = await fetch('/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: history })
                });
                const data = await resp.json();
                
                if (data.error) throw new Error(data.error);

                appendMessage('assistant', data.response);
                history.push({ role: 'assistant', content: data.response });

            } catch (err) {
                appendMessage('assistant', 'Error: ' + err.message);
            } finally {
                sendBtn.disabled = false;
                status.style.display = 'none';
            }
        }

        sendBtn.addEventListener('click', sendMessage);
        textInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    </script>
</body>
</html>
`;

const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
    } else if (req.method === 'POST' && req.url === '/chat') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', async () => {
            try {
                const { messages } = JSON.parse(body);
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
                            const finalResponse = json.message ? json.message.content : 'Error: No model response.';
                            res.writeHead(200, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ response: finalResponse }));
                        } catch (e) {
                            res.writeHead(500);
                            res.end(JSON.stringify({ error: 'Failed to parse Ollama response.' }));
                        }
                    });
                });

                const payload = {
                    model: 'gemma4:e2b',
                    messages: messages,
                    stream: false,
                    options: { temperature: 0.2, top_p: 0.9 }
                };

                ollamaReq.on('error', (err) => {
                    res.writeHead(500);
                    res.end(JSON.stringify({ error: 'Connection to Ollama failed.' }));
                });

                ollamaReq.write(JSON.stringify(payload));
                ollamaReq.end();

            } catch (err) {
                res.writeHead(500);
                res.end(JSON.stringify({ error: 'Bad request.' }));
            }
        });
    } else {
        res.writeHead(404).end();
    }
});

server.listen(PORT, () => console.log(`Server live on http://localhost:${PORT}`));
