#pragma once
#include <vector>
#include "../models/ASTNode.h"
#include "../core/AnalysisReport.h"

// Abstract Base Class for analyzers
class BaseAnalyzer {
public:
    virtual ~BaseAnalyzer() = default;
    
    // Pure virtual function
    virtual void analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) = 0;
};
