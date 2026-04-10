#include "APIHandler.h"
#include "../core/CodeParser.h"
#include "../analyzers/ConcreteAnalyzers.h"
#include <iostream>

using json = nlohmann::json;

json APIHandler::handleAnalyzeRequest(const std::string& codeBody, const std::string& language) {
    // 1. Parse Code
    CodeParser parser;
    auto astNodes = parser.parse(codeBody);

    // 2. Run Analyzers
    AnalysisReport report;
    DeadCodeAnalyzer().analyze(astNodes, report);
    LoopOptimizer().analyze(astNodes, report);
    MemoryLeakDetector().analyze(astNodes, report);

    std::cout << "Local analysis complete. Issues found: " << report.issues.size() << std::endl;

    // 3. Integrate with LLM (Mocked for now since no API key was provided)
    return callLLM(codeBody, report);
}

// Mocked LLM Call
json APIHandler::callLLM(const std::string& code, const AnalysisReport& localReport) {
    // In a real application, we would use httplib here to call OpenAI/Claude API.
    // Example:
    // httplib::Client cli("https://api.openai.com");
    // cli.set_bearer_token_auth("YOUR_API_KEY");
    // auto res = cli.Post("/v1/chat/completions", payload.dump(), "application/json");

    json suggestions = json::array();

    // Include the local findings in the final suggestions payload
    for (const auto& issue : localReport.issues) {
        suggestions.push_back({
            {"type", issue.type},
            {"line", issue.line},
            {"suggestion", "Consider addressing this finding detected by local static analysis: " + issue.description}
        });
    }

    // Add some mocked "AI-level" suggestions
    suggestions.push_back({
        {"type", "Refactor"},
        {"line", 1},
        {"suggestion", "Extract this logic into a separate, well-named function for better readability and testability."}
    });

    if (code.find("std::endl") != std::string::npos) {
        suggestions.push_back({
            {"type", "Performance"},
            {"line", 0}, // generic line or specific
            {"suggestion", "Avoid using std::endl as it forces a flush. Use '\\n' instead unless immediate output is required."}
        });
    }

    json result;
    result["status"] = "success";
    result["suggestions"] = suggestions;
    
    return result;
}
