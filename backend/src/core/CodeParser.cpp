#include "CodeParser.h"
#include <sstream>

std::vector<ASTNode> CodeParser::parse(const std::string& code) {
    std::vector<ASTNode> nodes;
    std::istringstream stream(code);
    std::string line;
    int lineNum = 1;

    // Extremely simplified regex-style/heuristic parsing to generate a pseudo-AST
    // In a real scenario, this would use Clang or Tree-sitter.
    
    while (std::getline(stream, line)) {
        if (line.find("for ") != std::string::npos || line.find("while ") != std::string::npos) {
            ASTNode loopNode{"Loop", line, lineNum, lineNum, {}};
            nodes.push_back(loopNode);
        } else if (line.find("new ") != std::string::npos || line.find("malloc") != std::string::npos) {
            ASTNode allocNode{"MemoryAllocation", line, lineNum, lineNum, {}};
            nodes.push_back(allocNode);
        } else if (line.find("return") != std::string::npos) {
            ASTNode retNode{"ReturnStatement", line, lineNum, lineNum, {}};
            nodes.push_back(retNode);
        } else if (!line.empty() && line.find_first_not_of(" {}") != std::string::npos) {
            ASTNode genericNode{"Statement", line, lineNum, lineNum, {}};
            nodes.push_back(genericNode);
        }
        lineNum++;
    }
    
    return nodes;
}
