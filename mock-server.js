const http = require('http');
const PORT = 18080;

// ===== OLLAMA CONFIG =====
const OLLAMA_HOST = 'http://127.0.0.1:11434';
const OLLAMA_MODEL = 'llama3.2'; // Locally installed model you already have

// ===== OOP Classes mirroring C++ backend =====
class ASTNode {
    constructor(type, value, lineStart) {
        this.type = type; this.value = value; this.lineStart = lineStart;
    }
}

class CodeParser {
    parse(code) {
        const nodes = [];
        code.split('\n').forEach((line, i) => {
            const num = i + 1;
            const trimmed = line.trim();
            if (/\b(for|while)\s*[\(:]/.test(trimmed))
                nodes.push(new ASTNode('Loop', trimmed, num));
            else if (/\bnew\b|malloc|calloc/.test(trimmed))
                nodes.push(new ASTNode('MemoryAllocation', trimmed, num));
            else if (/\breturn\b/.test(trimmed))
                nodes.push(new ASTNode('ReturnStatement', trimmed, num));
            else if (trimmed && !/^[{}]*$/.test(trimmed))
                nodes.push(new ASTNode('Statement', trimmed, num));
        });
        return nodes;
    }
}

class AnalysisReport {
    constructor() { this.issues = []; }
    addIssue(type, desc, line) { this.issues.push({ type, description: desc, line }); }
}

class DeadCodeAnalyzer {
    analyze(nodes, report) {
        let depth = 0;
        let returnedAtDepth = -1;
        for (const n of nodes) {
            const val = n.value || '';
            const opens = (val.match(/{/g) || []).length;
            const closes = (val.match(/}/g) || []).length;

            if (returnedAtDepth >= 0 && depth > returnedAtDepth && n.type !== 'ReturnStatement') {
                report.addIssue('Dead Code', `Unreachable code after return: "${val}"`, n.lineStart);
            }

            depth += opens;
            depth -= closes;

            if (returnedAtDepth >= 0 && depth <= returnedAtDepth) {
                returnedAtDepth = -1;
            }

            if (n.type === 'ReturnStatement') {
                returnedAtDepth = depth;
            }
        }
    }
}

class LoopOptimizer {
    analyze(nodes, report) {
        for (const n of nodes) {
            if (n.type !== 'Loop') continue;
            if (/while\s*\(\s*true\s*\)|while\s*\(\s*1\s*\)|while\s+True/.test(n.value))
                report.addIssue('Performance', 'Infinite loop detected — ensure a proper exit condition.', n.lineStart);
            else if (/\.size\(\)|\.length|len\(/.test(n.value))
                report.addIssue('Performance', 'Loop calls .size()/.length on every iteration. Cache it.', n.lineStart);
        }
    }
}

class MemoryLeakDetector {
    analyze(nodes, report) {
        for (const n of nodes) {
            if (n.type !== 'MemoryAllocation') continue;
            if (/\bnew\b/.test(n.value))
                report.addIssue('Memory Safety', 'Raw "new" detected. Use smart pointers to prevent leaks.', n.lineStart);
        }
    }
}

// ===== Ollama API Call =====
function callOllamaAPI(prompt) {
    return new Promise((resolve, reject) => {
        const parsed = new URL(`${OLLAMA_HOST}/api/generate`);

        const payload = JSON.stringify({
            model: OLLAMA_MODEL,
            prompt: prompt,
            stream: false, // We want the full response at once
            format: "json", // Force JSON output for reliable parsing
            options: {
                temperature: 0.1,
                num_predict: 4096
            }
        });

        const options = {
            hostname: parsed.hostname,
            port: parsed.port,
            path: parsed.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode !== 200) {
                    console.error(`[Ollama] HTTP ${res.statusCode}:`, data.substring(0, 300));
                    reject(new Error(`Ollama API returned HTTP ${res.statusCode}`));
                    return;
                }

                try {
                    const json = JSON.parse(data);
                    if (json && json.response) {
                        resolve(json.response);
                    } else {
                        console.error('Ollama response structure unexpected:', data.substring(0, 300));
                        reject(new Error('Unexpected structure'));
                    }
                } catch (e) {
                    console.error('Ollama JSON Parse Error:', e.message);
                    reject(e);
                }
            });
        });

        req.on('error', (e) => {
            if (e.code === 'ECONNREFUSED') {
                console.error('\n❌ Ollama is NOT running! Please open Ollama app or run "ollama serve".');
            } else {
                console.error('Ollama connection error:', e.message);
            }
            reject(e);
        });

        req.write(payload);
        req.end();
    });
}

// ===== Build AI Prompt =====
function buildPrompt(code, language, localIssues) {
    const localReport = localIssues.length > 0
        ? `\n\nLocal static analysis found these issues:\n${localIssues.map(i => `- [${i.type}] Line ${i.line}: ${i.description}`).join('\n')}`
        : '';

    return `Analyze the following ${language} code and return ONLY a JSON object exactly matching this format:

{
  "analysis": {
    "efficiencyScore": <number 0-100>,
    "verdict": "<one-line summary of code quality>",
    "suggestions": [
      { "type": "<Dead Code|Performance|Memory Safety|Refactor|Bug|Style>", "line": <integer>, "suggestion": "<specific actionable fix>" }
    ]
  },
  "explanation": {
    "summary": "<2-3 sentence description of what this code does>",
    "steps": ["<step 1>", "<step 2>", "<step 3>"],
    "complexity": { "time": "O(N)", "space": "O(1)" }
  },
  "optimizedCode": "<the 100% full, completely rewritten code>"
}

Rules:
- If there are any syntax errors, logical errors, or bugs in the provided code, you MUST list them in the "suggestions" array with type "Bug".
- The "optimizedCode" MUST NOT BE TRUNCATED! It MUST contain the entire original file with modifications. Do NOT use comments like "// rest of the code here". Keep writing the code until the very end of the file.
- Be specific about line numbers for any issues found.
- For efficiency score: 90+ = excellent, 70-89 = good, 40-69 = needs work, <40 = poor.
- Ensure the complexity metrics accurately reflect the big-O runtime of the code.
- NO extra markdown, NO conversational text.
- Include some meaningful suggestions and complexity.
${localReport}

CODE:
${code}`;
}

// ===== Fallback (Local-only analysis) =====
function fallbackAnalysis(code, language, report) {
    const suggestions = report.issues.map(i => ({
        type: i.type, line: i.line, suggestion: i.description
    }));

    suggestions.push({
        type: 'Refactor',
        line: 1,
        suggestion: 'Consider evaluating Ollama models properly by checking server logs.'
    });

    const score = Math.max(5, 100 - suggestions.length * 12);

    return {
        analysis: {
            efficiencyScore: score,
            verdict: score >= 60 ? 'Moderate code quality.' : 'Below average code quality.',
            suggestions
        },
        explanation: {
            summary: `This ${language} program processes data.`,
            steps: ['Initializes.', 'Processes.', 'Outputs.'],
            complexity: { time: 'N/A', space: 'N/A' }
        },
        optimizedCode: '// Ollama local AI failed to evaluate this properly. Check if Ollama is running.\n' + code
    };
}

// ===== HTTP Server =====
const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    if (req.method === 'POST' && req.url === '/api/analyze') {
        let body = '';
        req.on('data', c => body += c);
        req.on('end', async () => {
            try {
                const { code, language } = JSON.parse(body);

                // Local Pipeline
                const nodes = new CodeParser().parse(code || '');
                const report = new AnalysisReport();
                new DeadCodeAnalyzer().analyze(nodes, report);
                new LoopOptimizer().analyze(nodes, report);
                new MemoryLeakDetector().analyze(nodes, report);

                console.log(`\n[${language}] Analysis Requested...`);

                let result;
                try {
                    const prompt = buildPrompt(code, language, report.issues);
                    console.log(`[Ollama] Generating response with model '${OLLAMA_MODEL}'... (This may take a few seconds)`);
                    
                    const aiResponse = await callOllamaAPI(prompt);

                    // Parse AI response
                    let parsed;
                    try {
                        let cleaned = aiResponse.trim();
                        if (cleaned.startsWith('```')) {
                            cleaned = cleaned.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '');
                        }
                        parsed = JSON.parse(cleaned);
                    } catch (parseErr) {
                        console.error('Failed to parse AI JSON:', parseErr.message);
                        parsed = null;
                    }

                    if (parsed && parsed.analysis) {
                        result = parsed;
                        console.log(`[AI] Success! Score: ${result.analysis.efficiencyScore}`);
                    } else {
                        console.log('[AI] Invalid JSON format. Falling back.');
                        result = fallbackAnalysis(code, language, report);
                    }

                } catch (e) {
                    console.log('[AI] Connection Failed. Falling back to local analysis.');
                    result = fallbackAnalysis(code, language, report);
                }

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'success', ...result }));

            } catch (e) {
                console.error('Request error:', e.message);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'error', message: 'Invalid Input' }));
            }
        });
    } else {
        res.writeHead(404); res.end('Not found');
    }
});

server.listen(PORT, () => {
    console.log(`\n  ⚡ CodeOptAI Backend on http://localhost:${PORT}`);
    console.log(`  📡 POST /api/analyze`);
    console.log(`  🤖 AI Engine: ENABLED (OLLAMA Local AI)`);
    console.log(`  🔗 Model: ${OLLAMA_MODEL}`);
    console.log(`  🔥 100% Free, NO Rate Limits, NO API Keys Needed!`);
    console.log('');
});
