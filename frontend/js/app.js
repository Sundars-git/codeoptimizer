// CodeOptAI - App JavaScript

let editor;
let optimizedEditor;

// ===== Tab Switching =====
function switchTab(tabName) {
    // Hide all panels
    document.querySelectorAll('.tab-panel').forEach(p => { p.style.display = 'none'; });
    // Deactivate all buttons
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));

    // Show selected panel
    const panel = document.getElementById('tab-' + tabName);
    if (panel) {
        panel.style.display = 'flex';
    }
    // Activate button
    const btn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
    if (btn) btn.classList.add('active');

    // Refresh optimized editor layout if switching to that tab
    if (tabName === 'optimized' && optimizedEditor) {
        setTimeout(() => optimizedEditor.layout(), 50);
    }
}
// Make switchTab globally accessible (used by onclick in HTML)
window.switchTab = switchTab;

// ===== Matrix Rain Background =====
function initMatrix() {
    const canvas = document.getElementById('matrix-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const chars = '01アイウエオカキクケコ<>/{}[];=+-*&^%$#@!';
    const charArr = chars.split('');
    const fontSize = 13;
    const columns = Math.floor(canvas.width / fontSize);
    const drops = Array.from({ length: columns }, () => Math.random() * -50);

    function draw() {
        ctx.fillStyle = 'rgba(10, 10, 10, 0.04)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#00f5ff';
        ctx.font = fontSize + 'px monospace';
        for (let i = 0; i < drops.length; i++) {
            const text = charArr[Math.floor(Math.random() * charArr.length)];
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.98) drops[i] = 0;
            drops[i]++;
        }
    }
    setInterval(draw, 55);
    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
}

// ===== Monaco Editor =====
function initEditor() {
    const defaultCode = {
        cpp: `#include <iostream>
#include <vector>

int main() {
    int* leak = new int[100];
    
    std::vector<int> nums = {5, 3, 8, 1, 9};
    
    for(int i = 0; i < nums.size(); i++) {
        for(int j = 0; j < nums.size(); j++) {
            if(nums[j] > nums[j+1]) {
                int temp = nums[j];
                nums[j] = nums[j+1];
                nums[j+1] = temp;
            }
        }
    }
    
    for(int i = 0; i < nums.size(); i++) {
        std::cout << nums[i] << std::endl;
    }
    
    return 0;
    std::cout << "Done!" << std::endl;
}`,
        javascript: `function sortArray(arr) {
    var sorted = arr;
    for(var i = 0; i < sorted.length; i++) {
        for(var j = 0; j < sorted.length; j++) {
            if(sorted[j] > sorted[j+1]) {
                var temp = sorted[j];
                sorted[j] = sorted[j+1];
                sorted[j+1] = temp;
            }
        }
    }
    console.log("Sorted:", sorted);
    return sorted;
    console.log("This never runs");
}`,
        python: `def sort_list(data):
    result = data
    for i in range(len(result)):
        for j in range(len(result)):
            if result[j] > result[j+1]:
                temp = result[j]
                result[j] = result[j+1]
                result[j+1] = temp
    
    print("Sorted:", result)
    return result
    print("This never executes")`
    };

    editor = monaco.editor.create(document.getElementById('editor'), {
        value: defaultCode.cpp,
        language: 'cpp',
        theme: 'vs-dark',
        automaticLayout: true,
        minimap: { enabled: false },
        fontSize: 13,
        fontFamily: 'JetBrains Mono',
        scrollBeyondLastLine: false,
        padding: { top: 12 },
        lineHeight: 20,
        renderLineHighlight: 'gutter',
    });

    const langSel = document.getElementById('language-select');
    const fileLabel = document.getElementById('filename-label');
    const extMap = { cpp: 'main.cpp', javascript: 'index.js', python: 'main.py' };

    langSel.addEventListener('change', (e) => {
        const lang = e.target.value;
        monaco.editor.setModelLanguage(editor.getModel(), lang);
        editor.setValue(defaultCode[lang] || '');
        fileLabel.textContent = extMap[lang] || 'file';
    });
}

// ===== Analyze Button Handler =====
document.getElementById('optimize-btn').addEventListener('click', async () => {
    const code = editor.getValue();
    const language = document.getElementById('language-select').value;
    if (!code.trim()) return;

    const loading = document.getElementById('loading-state');
    const statusText = document.getElementById('status-text');

    // Show loading
    loading.style.display = 'flex';
    statusText.textContent = 'Analyzing...';

    // Switch to Analysis tab
    switchTab('analysis');

    try {
        const res = await fetch('http://localhost:18080/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, language })
        });
        const data = await res.json();

        renderAnalysis(data.analysis);
        renderExplanation(data.explanation);
        renderOptimizedCode(data.optimizedCode, language);
        statusText.textContent = 'Analysis complete';
    } catch (err) {
        console.error(err);
        document.getElementById('tab-analysis').innerHTML = `
            <div style="display:flex;align-items:center;gap:12px;padding:16px;border:1px solid rgba(239,68,68,0.2);background:rgba(239,68,68,0.05);border-radius:8px;">
                <svg class="w-5 h-5 text-red-400" style="flex-shrink:0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <span style="color:#f87171;font-family:'JetBrains Mono',monospace;font-size:12px">Cannot reach backend at localhost:18080. Is the server running?</span>
            </div>`;
        statusText.textContent = 'Error';
    } finally {
        loading.style.display = 'none';
    }
});

// ===== Render: Analysis Tab =====
function renderAnalysis(analysis) {
    const container = document.getElementById('tab-analysis');
    container.innerHTML = '';
    if (!analysis) return;

    const score = analysis.efficiencyScore || 0;
    let scoreColor = '#f87171';
    if (score >= 70) scoreColor = '#22c55e';
    else if (score >= 40) scoreColor = '#f59e0b';

    // Efficiency Score Card
    const scoreCard = document.createElement('div');
    scoreCard.className = 'suggestion-card';
    scoreCard.style.cssText = 'border:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.4);border-radius:10px;padding:16px;animation-delay:0s';
    scoreCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span style="font-size:11px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.05em">Efficiency Score</span>
            <span style="font-size:28px;font-weight:800;color:${scoreColor}">${score}<span style="font-size:13px;color:#555">/100</span></span>
        </div>
        <div class="efficiency-bar">
            <div class="efficiency-bar-fill" style="width:${score}%;background:linear-gradient(90deg,${scoreColor},${scoreColor}88)"></div>
        </div>
        <p style="font-size:11px;color:#666;margin-top:8px;font-family:'JetBrains Mono',monospace">${analysis.verdict || ''}</p>
    `;
    container.appendChild(scoreCard);

    // Issue Cards
    if (analysis.suggestions && analysis.suggestions.length > 0) {
        analysis.suggestions.forEach((issue, i) => {
            let badgeClass = 'badge-refactor';
            const t = (issue.type || '').toLowerCase();
            if (t.includes('memory') || t.includes('leak')) badgeClass = 'badge-memory';
            else if (t.includes('performance')) badgeClass = 'badge-performance';
            else if (t.includes('dead')) badgeClass = 'badge-deadcode';

            const card = document.createElement('div');
            card.className = 'suggestion-card';
            card.style.cssText = `border:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.4);border-radius:10px;padding:16px;display:flex;flex-direction:column;gap:8px;animation-delay:${(i + 1) * 0.12}s`;
            card.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center">
                    <span class="${badgeClass}" style="padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em">${issue.type}</span>
                    ${issue.line > 0 ? `<span style="color:#555;font-family:'JetBrains Mono',monospace;font-size:10px">Line ${issue.line}</span>` : ''}
                </div>
                <p style="color:#999;font-size:12px;font-family:'JetBrains Mono',monospace;line-height:1.6;padding-left:12px;border-left:2px solid rgba(255,255,255,0.05)">${issue.suggestion}</p>
            `;
            container.appendChild(card);
        });
    }
}

// ===== Render: Explanation Tab =====
function renderExplanation(explanation) {
    const container = document.getElementById('tab-explanation');
    container.innerHTML = '';
    if (!explanation) return;

    // Summary
    const summaryEl = document.createElement('div');
    summaryEl.className = 'explanation-block suggestion-card';
    summaryEl.style.animationDelay = '0.1s';
    summaryEl.innerHTML = `
        <h3>
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            What This Code Does
        </h3>
        <p>${explanation.summary || ''}</p>
    `;
    container.appendChild(summaryEl);

    // Steps
    if (explanation.steps && explanation.steps.length > 0) {
        const stepsEl = document.createElement('div');
        stepsEl.className = 'explanation-block suggestion-card';
        stepsEl.style.animationDelay = '0.3s';
        let html = `<h3>
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"></path></svg>
            Step-by-Step Breakdown
        </h3>`;
        html += '<ol style="list-style:decimal;padding-left:20px;display:flex;flex-direction:column;gap:8px;color:#aaa;font-size:12px;font-family:\'JetBrains Mono\',monospace;line-height:1.7">';
        explanation.steps.forEach(step => { html += `<li>${step}</li>`; });
        html += '</ol>';
        stepsEl.innerHTML = html;
        container.appendChild(stepsEl);
    }

    // Complexity
    if (explanation.complexity) {
        const compEl = document.createElement('div');
        compEl.className = 'explanation-block suggestion-card';
        compEl.style.animationDelay = '0.5s';
        compEl.innerHTML = `
            <h3>
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg>
                Complexity
            </h3>
            <div style="display:flex;gap:32px;margin-top:4px">
                <div style="text-align:center">
                    <span style="font-size:20px;font-weight:700;color:#a855f7">${explanation.complexity.time || 'N/A'}</span>
                    <p style="font-size:10px;color:#555;margin-top:2px">Time</p>
                </div>
                <div style="text-align:center">
                    <span style="font-size:20px;font-weight:700;color:#00f5ff">${explanation.complexity.space || 'N/A'}</span>
                    <p style="font-size:10px;color:#555;margin-top:2px">Space</p>
                </div>
            </div>
        `;
        container.appendChild(compEl);
    }
}

// ===== Render: Optimized Code Tab =====
function renderOptimizedCode(code, language) {
    if (!code) return;

    document.getElementById('optimized-empty').style.display = 'none';
    const editorEl = document.getElementById('optimized-editor');
    const footerEl = document.getElementById('optimized-footer');
    editorEl.style.display = 'block';
    footerEl.style.display = 'flex';

    if (optimizedEditor) {
        optimizedEditor.setValue(code);
        monaco.editor.setModelLanguage(optimizedEditor.getModel(), language);
    } else {
        optimizedEditor = monaco.editor.create(editorEl, {
            value: code,
            language: language,
            theme: 'vs-dark',
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'JetBrains Mono',
            scrollBeyondLastLine: false,
            padding: { top: 12 },
            lineHeight: 20,
            readOnly: true,
            renderLineHighlight: 'none',
        });
    }

    document.getElementById('copy-btn').onclick = () => {
        navigator.clipboard.writeText(code).then(() => {
            const btn = document.getElementById('copy-btn');
            const original = btn.innerHTML;
            btn.innerHTML = `<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg> Copied!`;
            btn.style.color = '#22c55e';
            setTimeout(() => { btn.innerHTML = original; btn.style.color = ''; }, 2000);
        });
    };
}

// ===== Init =====
window.onload = () => {
    initMatrix();
    require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.38.0/min/vs' } });
    require(['vs/editor/editor.main'], function () {
        initEditor();
    });
};
