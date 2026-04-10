cmake_minimum_required(VERSION 3.15)
project(CodeOptAI CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include(FetchContent)

# Fetch Crow
FetchContent_Declare(
    Crow
    GIT_REPOSITORY https://github.com/CrowCpp/Crow.git
    GIT_TAG        v1.0+5
)
FetchContent_MakeAvailable(Crow)

# Fetch nlohmann/json
FetchContent_Declare(
    json
    GIT_REPOSITORY https://github.com/nlohmann/json.git
    GIT_TAG        v3.11.3
)
FetchContent_MakeAvailable(json)

# Fetch cpp-httplib (for OpenAI requests)
FetchContent_Declare(
    httplib
    GIT_REPOSITORY https://github.com/yhirose/cpp-httplib.git
    GIT_TAG        v0.14.1
)
FetchContent_MakeAvailable(httplib)

add_executable(codeoptai_server 
    src/main.cpp
    src/api/APIHandler.cpp
    src/core/CodeParser.cpp
    src/analyzers/ConcreteAnalyzers.cpp
)

# cpp-httplib on windows usually needs wsock32 and ws2_32
if (WIN32)
    target_link_libraries(codeoptai_server PRIVATE wsock32 ws2_32 crypt32)
endif()

target_link_libraries(codeoptai_server PRIVATE Crow::Crow nlohmann_json::nlohmann_json httplib::httplib)
target_include_directories(codeoptai_server PRIVATE src)
