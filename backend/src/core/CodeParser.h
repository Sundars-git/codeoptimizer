#pragma once
#include <string>
#include <vector>
#include "../models/ASTNode.h"

class CodeParser {
public:
    // Takes raw code string and produces a simulated AST structure
    std::vector<ASTNode> parse(const std::string& code);
};
