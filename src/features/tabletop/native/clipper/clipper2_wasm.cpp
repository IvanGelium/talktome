// C ABI wrapper around Clipper2 for TalkToMe tabletop.
// Coordinates are 32-bit fixed-point ticks (world * CLIPPER_SCALE).
#include <cstdint>
#include <vector>
#include "clipper2/clipper.h"

using namespace Clipper2Lib;

// Input format (int32): [pathCount, n0, x0, y0, ..., n1, ...]
// Output format (int32): [polyCount, outerN, holeCount, x..., holes...]
static std::vector<int32_t> g_result;

static bool readPaths(const int32_t* data, int32_t len, Paths64& out) {
  if (!data || len <= 0) return true;
  int32_t off = 0;
  const int32_t count = data[off++];
  if (count < 0) return false;
  out.reserve(static_cast<size_t>(count));
  for (int32_t p = 0; p < count; ++p) {
    if (off + 1 > len) return false;
    const int32_t n = data[off++];
    if (n < 0 || off + n * 2 > len) return false;
    Path64 path;
    path.reserve(static_cast<size_t>(n));
    for (int32_t i = 0; i < n; ++i) {
      const int32_t x = data[off++];
      const int32_t y = data[off++];
      path.push_back(Point64(x, y));
    }
    out.push_back(std::move(path));
  }
  return true;
}

static void writePolygon(const PolyPath64* poly, std::vector<int32_t>& out) {
  const Path64& outer = poly->Polygon();
  int32_t holeCount = 0;
  for (size_t i = 0; i < poly->Count(); ++i) {
    if (poly->Child(i)->IsHole()) ++holeCount;
  }
  out.push_back(static_cast<int32_t>(outer.size()));
  out.push_back(holeCount);
  for (const auto& pt : outer) {
    out.push_back(static_cast<int32_t>(pt.x));
    out.push_back(static_cast<int32_t>(pt.y));
  }
  for (size_t i = 0; i < poly->Count(); ++i) {
    const PolyPath64* hole = poly->Child(i);
    if (!hole->IsHole()) continue;
    const Path64& hp = hole->Polygon();
    out.push_back(static_cast<int32_t>(hp.size()));
    for (const auto& pt : hp) {
      out.push_back(static_cast<int32_t>(pt.x));
      out.push_back(static_cast<int32_t>(pt.y));
    }
  }
}

static int32_t serializeTree(const PolyTree64& tree) {
  g_result.clear();
  std::vector<const PolyPath64*> stack;
  for (size_t i = 0; i < tree.Count(); ++i) stack.push_back(tree.Child(i));
  std::vector<const PolyPath64*> outers;
  while (!stack.empty()) {
    const PolyPath64* node = stack.back();
    stack.pop_back();
    if (!node->IsHole()) outers.push_back(node);
    for (size_t i = 0; i < node->Count(); ++i) stack.push_back(node->Child(i));
  }
  g_result.push_back(static_cast<int32_t>(outers.size()));
  for (const PolyPath64* node : outers) writePolygon(node, g_result);
  return static_cast<int32_t>(outers.size());
}

static bool feedClipper(Clipper64& clipper, const int32_t* subjectData, int32_t subjectLen,
                        const int32_t* clipData, int32_t clipLen, Paths64& subjectOut, Paths64& clipOut) {
  if (!readPaths(subjectData, subjectLen, subjectOut)) return false;
  if (!readPaths(clipData, clipLen, clipOut)) return false;
  if (!subjectOut.empty()) clipper.AddSubject(subjectOut);
  if (!clipOut.empty()) clipper.AddClip(clipOut);
  return true;
}

extern "C" {

int32_t tt_clip_boolean(int32_t clipType, int32_t fillRule,
                        const int32_t* subjectData, int32_t subjectLen,
                        const int32_t* clipData, int32_t clipLen) {
  Paths64 subject, clip;
  Clipper64 clipper;
  if (!feedClipper(clipper, subjectData, subjectLen, clipData, clipLen, subject, clip))
    return -1;
  PolyTree64 tree;
  if (!clipper.Execute(static_cast<ClipType>(clipType), static_cast<FillRule>(fillRule), tree))
    return -1;
  return serializeTree(tree);
}

static int32_t pathsToTree(const Paths64& paths, int32_t fillRule) {
  Clipper64 clipper;
  if (!paths.empty()) clipper.AddSubject(paths);
  PolyTree64 tree;
  if (!clipper.Execute(ClipType::Union, static_cast<FillRule>(fillRule), tree))
    return -1;
  return serializeTree(tree);
}

int32_t tt_clip_inflate(const int32_t* pathsData, int32_t pathsLen,
                        double delta, int32_t joinType, int32_t endType,
                        double miterLimit, double arcTolerance) {
  Paths64 paths;
  if (!readPaths(pathsData, pathsLen, paths))
    return -1;
  const Paths64 inflated = InflatePaths(paths, delta,
    static_cast<JoinType>(joinType), static_cast<EndType>(endType), miterLimit, arcTolerance);
  return pathsToTree(inflated, static_cast<int32_t>(FillRule::NonZero));
}

int32_t tt_clip_simplify(const int32_t* pathsData, int32_t pathsLen, double epsilon) {
  Paths64 paths;
  if (!readPaths(pathsData, pathsLen, paths))
    return -1;
  const Paths64 simplified = SimplifyPaths(paths, epsilon, false);
  return pathsToTree(simplified, static_cast<int32_t>(FillRule::NonZero));
}

const int32_t* tt_clip_result_ptr() { return g_result.data(); }
int32_t tt_clip_result_size() { return static_cast<int32_t>(g_result.size()); }

} // extern "C"
