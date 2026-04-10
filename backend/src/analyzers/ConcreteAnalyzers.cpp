#include "ConcreteAnalyzers.h"

void DeadCodeAnalyzer::analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) {
    bool hasReturned = false;
    for (const auto& node : nodes) {
        if (hasReturned && node.type != "ReturnStatement") {
            report.addIssue("Dead Code", "Unreachable code detected after return statement.", node.lineStart);
        }
        if (node.type == "ReturnStatement") {
            hasReturned = true;
        }
    }
}

void LoopOptimizer::analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) {
    for (const auto& node : nodes) {
        if (node.type == "Loop") {
            report.addIssue("Performance", "Potential loop optimization check. Consider unrolling or verifying termination condition.", node.lineStart);
        }
    }
}

void MemoryLeakDetector::analyze(const std::vector<ASTNode>& nodes, AnalysisReport& report) {
    int allocations = 0;
    int allocationsLine = -1;
    for (const auto& node : nodes) {
        if (node.type == "MemoryAllocation") {
            allocations++;
            if (allocationsLine == -1) allocationsLine = node.lineStart;
        }
        // In reality, we'd look for delete/free and scope tracking
    }
    if (allocations > 0) {
        report.addIssue("Memory Safety", "Dynamic memory allocation detected. Ensure proper deallocation to prevent leaks.", allocationsLine);
    }
}
