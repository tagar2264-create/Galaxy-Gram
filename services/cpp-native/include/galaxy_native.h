#pragma once
#include <cstddef>
namespace galaxy {
const char* native_module_status();
bool valid_message_size(const char* data, std::size_t length);
}
