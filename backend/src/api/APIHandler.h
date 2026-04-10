#pragma once
#include <string>
#include <nlohmann/json.hpp>
#include "../core/AnalysisReport.h"

class APIHandler {
public:
    static nlohmann::json handleAnalyzeRequest(const std::string& codeBody, const std::string& language);

private:
    static nlohmann::json callLLM(const std::string& code, const AnalysisReport& localReport);
};
