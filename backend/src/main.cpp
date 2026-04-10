#include <crow.h>
#include <nlohmann/json.hpp>
#include "api/APIHandler.h"

int main() {
    crow::SimpleApp app;

    // CORS handler middleware equivalent using route options
    CROW_ROUTE(app, "/api/analyze").methods(crow::HTTPMethod::POST, crow::HTTPMethod::OPTIONS)([](const crow::request& req) {
        if (req.method == crow::HTTPMethod::OPTIONS) {
            crow::response res(204);
            res.add_header("Access-Control-Allow-Origin", "*");
            res.add_header("Access-Control-Allow-Methods", "POST, OPTIONS");
            res.add_header("Access-Control-Allow-Headers", "Content-Type");
            return res;
        }

        auto body = nlohmann::json::parse(req.body, nullptr, false);
        if (body.is_discarded()) {
            crow::response res(400, "Invalid JSON");
            res.add_header("Access-Control-Allow-Origin", "*");
            return res;
        }

        std::string code = body.value("code", "");
        std::string language = body.value("language", "cpp");

        auto responseJson = APIHandler::handleAnalyzeRequest(code, language);

        crow::response res(responseJson.dump());
        res.add_header("Content-Type", "application/json");
        res.add_header("Access-Control-Allow-Origin", "*");
        
        return res;
    });

    std::cout << "Starting CodeOptAI Backend on http://localhost:18080" << std::endl;
    app.port(18080).multithreaded().run();

    return 0;
}
