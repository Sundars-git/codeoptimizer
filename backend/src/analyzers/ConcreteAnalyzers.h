#pragma once
#include "BaseAnalyzer.h"

class DeadCodeAnalyzer : public BaseAnalyzer {
public:
    void analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) override;
};

class LoopOptimizer : public BaseAnalyzer {
public:
    void analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) override;
};

class MemoryLeakDetector : public BaseAnalyzer {
public:
    void analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) override;
};
