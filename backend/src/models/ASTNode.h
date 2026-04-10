#pragma once
#include <string>
#include <vector>

struct ASTNode {
    std::string type;
    std::string value;
    int lineStart;
    int lineEnd;

    // A simplified tree structure for our pseudo-AST
    std::vector<ASTNode> children;
};
