cmake_minimum_required(VERSION 3.20)
project(talktome_libmypaint_wasm LANGUAGES C)

set(CMAKE_C_STANDARD 99)
set(CMAKE_C_STANDARD_REQUIRED ON)

# Path is relative to this file: src/features/drawing/native -> repo root.
get_filename_component(REPO_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/../../../.." ABSOLUTE)
set(LIBMYPAINT_DIR "${REPO_ROOT}/vendor/libmypaint-1.6.1")
set(JSON_C_DIR "${REPO_ROOT}/vendor/json-c-0.17")
set(WASM_OUTPUT_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../wasm")

if(NOT EXISTS "${LIBMYPAINT_DIR}/mypaint-brush.c")
  message(FATAL_ERROR "libmypaint source is missing at ${LIBMYPAINT_DIR}")
endif()
if(NOT EXISTS "${JSON_C_DIR}/CMakeLists.txt")
  message(FATAL_ERROR "json-c source is missing at ${JSON_C_DIR}")
endif()

find_package(Python3 COMPONENTS Interpreter REQUIRED)

set(GENERATED_DIR "${CMAKE_CURRENT_BINARY_DIR}/generated")
file(MAKE_DIRECTORY "${GENERATED_DIR}")
set(GEN_PUBLIC_HEADER "${GENERATED_DIR}/mypaint-brush-settings-gen.h")
set(GEN_INTERNAL_HEADER "${GENERATED_DIR}/brushsettings-gen.h")

# The GitHub source archive does not ship generated brush-setting headers.
add_custom_command(
  OUTPUT "${GEN_PUBLIC_HEADER}" "${GEN_INTERNAL_HEADER}"
  COMMAND "${Python3_EXECUTABLE}" "${LIBMYPAINT_DIR}/generate.py"
          "${GEN_PUBLIC_HEADER}" "${GEN_INTERNAL_HEADER}"
  DEPENDS "${LIBMYPAINT_DIR}/generate.py" "${LIBMYPAINT_DIR}/brushsettings.json"
  WORKING_DIRECTORY "${LIBMYPAINT_DIR}"
  COMMENT "Generating libmypaint brush setting headers"
  VERBATIM
)

set(LIBMYPAINT_SOURCES
  "${LIBMYPAINT_DIR}/brushmodes.c"
  "${LIBMYPAINT_DIR}/fifo.c"
  "${LIBMYPAINT_DIR}/helpers.c"
  "${LIBMYPAINT_DIR}/mypaint-mapping.c"
  "${LIBMYPAINT_DIR}/mypaint.c"
  "${LIBMYPAINT_DIR}/mypaint-brush.c"
  "${LIBMYPAINT_DIR}/mypaint-brush-settings.c"
  "${LIBMYPAINT_DIR}/mypaint-fixed-tiled-surface.c"
  "${LIBMYPAINT_DIR}/mypaint-matrix.c"
  "${LIBMYPAINT_DIR}/mypaint-symmetry.c"
  "${LIBMYPAINT_DIR}/mypaint-rectangle.c"
  "${LIBMYPAINT_DIR}/mypaint-surface.c"
  "${LIBMYPAINT_DIR}/mypaint-tiled-surface.c"
  "${LIBMYPAINT_DIR}/operationqueue.c"
  "${LIBMYPAINT_DIR}/rng-double.c"
  "${LIBMYPAINT_DIR}/tilemap.c"
)

# Deliberately avoid -ffast-math: the same stroke must be reproducible across
# browsers and CPUs.  We also disable FMA contraction to keep FP results stable.
add_compile_options(-O2 -ffp-contract=off -fno-fast-math)
set(CMAKE_C_FLAGS_RELEASE "-O2 -DNDEBUG" CACHE STRING "" FORCE)

# Keep json-c minimal: the editor only needs to read .myb brush JSON.
set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
set(BUILD_STATIC_LIBS ON CACHE BOOL "" FORCE)
set(BUILD_APPS OFF CACHE BOOL "" FORCE)
set(BUILD_TESTING OFF CACHE BOOL "" FORCE)
set(DISABLE_WERROR ON CACHE BOOL "" FORCE)
set(DISABLE_THREAD_LOCAL_STORAGE ON CACHE BOOL "" FORCE)
set(DISABLE_EXTRA_LIBS ON CACHE BOOL "" FORCE)
set(ENABLE_THREADING OFF CACHE BOOL "" FORCE)
set(DISABLE_JSON_POINTER ON CACHE BOOL "" FORCE)
set(DISABLE_JSON_PATCH ON CACHE BOOL "" FORCE)
add_subdirectory("${JSON_C_DIR}" "${CMAKE_CURRENT_BINARY_DIR}/json-c" EXCLUDE_FROM_ALL)

add_library(mypaint_core STATIC ${LIBMYPAINT_SOURCES} "${GEN_PUBLIC_HEADER}" "${GEN_INTERNAL_HEADER}")
target_include_directories(mypaint_core PUBLIC
  "${LIBMYPAINT_DIR}"
  "${GENERATED_DIR}"
  "${CMAKE_CURRENT_SOURCE_DIR}"
)
target_link_libraries(mypaint_core PUBLIC json-c)

add_executable(talktome_mypaint_wasm
  "${CMAKE_CURRENT_SOURCE_DIR}/talktome_mypaint_wasm.c"
)
target_link_libraries(talktome_mypaint_wasm PRIVATE mypaint_core)
target_include_directories(talktome_mypaint_wasm PRIVATE
  "${LIBMYPAINT_DIR}"
  "${GENERATED_DIR}"
  "${CMAKE_CURRENT_SOURCE_DIR}"
)

file(MAKE_DIRECTORY "${WASM_OUTPUT_DIR}")
set_target_properties(talktome_mypaint_wasm PROPERTIES
  OUTPUT_NAME "libmypaint"
  SUFFIX ".mjs"
  RUNTIME_OUTPUT_DIRECTORY "${WASM_OUTPUT_DIR}"
)

target_link_options(talktome_mypaint_wasm PRIVATE
  "-sMODULARIZE=1"
  "-sEXPORT_ES6=1"
  "-sEXPORT_NAME=createLibMyPaintModule"
  "-sENVIRONMENT=web,worker,node"
  "-sALLOW_MEMORY_GROWTH=1"
  "-sINITIAL_MEMORY=33554432"
  "-sMAXIMUM_MEMORY=536870912"
  "-sSTACK_SIZE=1048576"
  "-sFILESYSTEM=0"
  "-sEXPORTED_RUNTIME_METHODS=ccall,cwrap,UTF8ToString,stringToUTF8,lengthBytesUTF8,HEAPU8,HEAP32,HEAPF32"
)
