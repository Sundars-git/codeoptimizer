# CodeOptAI - Real-Time Code Analysis & Optimization Engine

CodeOptAI is a futuristic, highly responsive web application that provides real-time static and AI-powered code analysis. Built with a sleek cybersecurity-themed UI (featuring a dynamic Matrix rain background and Monaco Editor), it evaluates code efficiency, detects memory leaks, flags dead code, and optimally rewrites logic.

## Features
- **Dynamic IDE Interface:** Integrated Monaco editor with proper syntax highlighting.
- **Three-Panel Results System:**
  - **Analysis:** Provides an efficiency score (0-100) and displays detailed breakdown of bugs, potential memory leaks, performance bottlenecks, and dead code.
  - **Explanation:** Breaks down what the logic of the code is doing step-by-step and calculates Big-O Time & Space complexities.
  - **Optimized Code:** AI-driven fully-rewritten file rectifying the detected issues.
- **Local Static Analyzer:** A lightweight C++ parsing module built into Node.js, capable of detecting scope-aware dead code, infinite loops, and `new` keyword mismanagement.
- **AI Backend Fallbacks (Ollama / Gemini / OpenRouter):** Integrates gracefully with powerful LLM engines to provide robust semantic code evaluations. Works totally offline and free via local Ollama models.

## Installation & Setup

### Prerequisites
- Node.js (v16+)
- Ollama (Optional, for 100% free local AI analysis)

### 1. Running the Backend
The backend proxy handles code analysis requests, static parsing, and communicating with Ollama.
\`\`\`bash
# Start the Node mock-server on port 18080
node mock-server.js
\`\`\`

### 2. Running the Frontend
The frontend is built with purely vanilla JS, HTML, and CSS for lightning-fast performance.
\`\`\`bash
# Serve the frontend on port 3000
npx serve ./frontend -l 3000
\`\`\`
Visit `http://localhost:3000` in your web browser.

## Customizing the AI Backend
By default, the backend (`mock-server.js`) is configured to query a local `llama3.2` model hosted on Ollama at `http://127.0.0.1:11434`. 
If you prefer cloud APIs (like Google Gemini or OpenRouter), simply replace the `callOllamaAPI` implementation in the server code with the provided `callGeminiAPI` methods.

## Built With
- **Frontend:** Vanilla JavaScript, HTML5, TailwindCSS (for utility layout), Vanilla CSS (animations & styling)
- **Editor:** Microsoft Monaco Editor CDN
- **Backend:** Node.js

## License
MIT License.
