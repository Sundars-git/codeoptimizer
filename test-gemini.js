const https = require('https');

const key = process.env.GEMINI_API_KEY;
console.log('Key present:', !!key);
console.log('Key starts with:', key ? key.substring(0, 10) + '...' : 'NONE');

const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;
const parsed = new URL(url);

const payload = JSON.stringify({
    contents: [{ parts: [{ text: 'Reply with exactly this JSON: {"test":"ok"}' }] }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 100 }
});

const req = https.request({
    hostname: parsed.hostname,
    path: parsed.pathname + parsed.search,
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
    }
}, (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
        console.log('HTTP Status:', res.statusCode);
        console.log('Response:', data.substring(0, 1000));
    });
});

req.on('error', e => console.log('Network Error:', e.message));
req.write(payload);
req.end();
