#pragma once
#include <string>
#include <vector>

struct Issue {
    std::string type;
    std::string description;
    int line;
};

class AnalysisReport {
public:
    std::vector<Issue> issues;

    void addIssue(const std::string& type, const std::string& description, int line) {
        issues.push_back({type, description, line});
    }

    std::string summary() const {
        std::string res = "Analysis Report:\n";
        for (const auto& issue : issues) {
            res += "- [" + issue.type + "] line " + std::to_string(issue.line) + ": " + issue.description + "\n";
        }
        return res;
    }
};
