import type { TabletopAnimationFrame, TabletopVisualTransform } from '@/features/tabletop/engine/animationDirector'
import type { Camera2D } from '@/features/tabletop/engine/camera2d'
import type { LinePlacement } from '@/features/tabletop/engine/gestureMath'
import type { GhostPathPreview } from '@/features/tabletop/engine/ghostMove'
import type { StagingRect } from '@/features/tabletop/model/staging'
import type { ChipSideConfig } from '@/features/tabletop/types/chipEditor'
import type { PlacedChip, PlacedField, PlacedStack, PlayerSlot, TabletopFrame, TabletopSession } from '@/features/tabletop/types/session'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'
import { bakeSvgToAlphaMask, bakeSvgToBitmap, buildChipSideSvg, buildChipStampMaskSvg } from '@/features/tabletop/engine/chipBaker'
import { stackSpreadPlacementId } from '@/features/tabletop/engine/gestureMath'
import { createMaterialDetailTexture } from '@/features/tabletop/engine/materialTextures'
import { getChipLight, getChipLightVisibilityPolygon } from '@/features/tabletop/model/dungeonVision'
import { getFrameSide } from '@/features/tabletop/model/frame'
import { DEFAULT_SHADOW_SAMPLES, getEntityHeight, getLightFlickerMultiplier, getShadowProjection, getShadowWorldResolution, getStackHeight, LIGHT_FLICKER_REFRESH_MS, LIGHTING_EXPOSURE, SHADOW_LENGTH_SCALE, TABLETOP_MAX_LIGHTS } from '@/features/tabletop/model/lighting'
import { PLAYER_TOKEN_HALF_SIZE, PLAYER_TOKEN_SIZE } from '@/features/tabletop/model/playerSlots'
import { getStagingRect, isStagingBoxDecorVisible, normalizeStagingConfig } from '@/features/tabletop/model/staging'
import { t } from '@/i18n'
import { mediaDbService } from '@/services/db/mediaDb'
import { getDefaultAvatarUrl, isDefaultAvatar } from '@/utils/defaultUser'

// Длинные тени сильнее размываются на дальнем конце, чтобы 32 сэмпла не давали
// заметных ступеней; распределение сэмплов для них же становится равномернее.
const SHADOW_BLUR_EXTRA_LOD = 1.5
const SHADOW_BLUR_MAX_LOD = 6
const SHADOW_SAMPLE_EXPONENT_MAX = 1.8
const SHADOW_SAMPLE_EXPONENT_MIN = 1.05
const SHADOW_SAMPLE_EXPONENT_REDUCTION = 0.75

function hexToRgbaString(hex: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  const value = match
    ? Number.parseInt(match[1]!, 16)
    : 0xFFB36B
  const red = (value >> 16) & 255
  const green = (value >> 8) & 255
  const blue = value & 255
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

const MATERIAL_MATTE = 0
const MATERIAL_PAPER = 1
const MATERIAL_GLOSSY_PAPER = 2
const MATERIAL_PLASTIC = 3
const MATERIAL_FIELD = 4
const MATERIAL_TABLE = 5
const SURFACE_CORNER_RADIUS = 0.28
const TABLE_BEVEL_WIDTH = 0.4
const TABLE_BEVEL_STRENGTH = 2.0
const TABLE_BEVEL_DARKEN = 0.28
const TABLE_BEVEL_SHEEN = 0.8
const FIELD_BEVEL_WIDTH = 0.22
const FIELD_BEVEL_STRENGTH = 2.4
const FIELD_BEVEL_DARKEN = 0.35
const FIELD_BEVEL_SHEEN = 0.8
const FRAME_BEVEL_WIDTH = 0.16
const FRAME_BEVEL_STRENGTH = 0.9
const FRAME_BEVEL_DARKEN = 0.2
const FRAME_BEVEL_SHEEN = 0.4
const CHIP_BEVEL_STRENGTH = 1.5
const CARD_BEVEL_STRENGTH = 1.2
const FIELD_SHADOW_OPACITY = 0.5
const PLAYER_AVATAR_ELEVATION = 4
const PLAYER_AVATAR_TEXTURE_SIZE = 256
const PLAYER_AVATAR_BEVEL_STRENGTH = 1.5
const PLAYER_AVATAR_BEVEL_DARKEN = 0.28
const PLAYER_AVATAR_BEVEL_SHEEN = 0.55
const PLAYER_RING_SIZE = PLAYER_TOKEN_SIZE + 1.6
const STAGING_BOX_ELEVATION = 4
const STAGING_BOX_BEVEL_WIDTH = 0.35
const STAGING_BOX_BEVEL_STRENGTH = 1.5
const STAGING_BOX_BEVEL_DARKEN = 0.28
const STAGING_BOX_BEVEL_SHEEN = 0.55
const BACKGROUND_TABLE_HEIGHT = 4

/** Параметры независимой от ламп контактной тени под объектами. */
const CONTACT_SHADOW_OPACITY = 0.28
const CONTACT_SHADOW_PADDING_RATIO = 0.18
const CONTACT_SHADOW_PADDING_MIN = 0.15
const CONTACT_SHADOW_PADDING_MAX = 0.82
/**
 * Внутренний силуэт тени чуть меньше SVG-рамки: тень заходит под прозрачный
 *  зазор между квад-границей и фактическим телом карты/фишки.
 */
const CONTACT_SHADOW_BODY_INSET = 0.85

/** Ограничение параллельного запекания SVG-текстур и бюджет запуска на кадр. */
const CHIP_BAKE_CONCURRENCY = 4
const CHIP_BAKE_FRAME_BUDGET_MS = 6

const GRID_VS = `#version 300 es
layout(location = 0) in vec2 a_pos; // 0..1

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;
uniform vec2 u_worldSize;

out vec2 v_worldPos;

void main() {
  vec2 worldPos = a_pos * u_worldSize;
  v_worldPos = worldPos;

  vec2 rel = worldPos - u_camPos;
  float c = cos(u_camRot);
  float s = sin(u_camRot);
  vec2 rotated = vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
  vec2 ndc = (rotated * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`

const GRID_FS = `#version 300 es
precision highp float;

in vec2 v_worldPos;

uniform int u_gridType;      // 0 = quad, 1 = hex
uniform float u_cellUnits;   // размер основной клетки в юнитах
uniform float u_subdivisions;// деление основной клетки (1, 2, 4)
uniform float u_lineWidth;   // толщина линии в пикселях
uniform float u_gridRot;     // радианы
uniform vec2 u_gridOffset;
uniform vec4 u_color;        // rgb + базовая альфа (0..1)

out vec4 outColor;

// Расстояние до границы гексагона (pointy-top)
float hexDist(vec2 p) {
  p = abs(p);
  return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
}

float computeHexAlpha(vec2 uv, float pxWidth) {
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(uv, r) - h;
  vec2 b = mod(uv - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;

  float distToEdge = 0.5 - hexDist(gv);
  return 1.0 - smoothstep(0.0, pxWidth, distToEdge);
}

float computeQuadAlpha(vec2 uv, float pxWidth) {
  vec2 grid = abs(fract(uv - 0.5) - 0.5);
  float distToEdge = min(grid.x, grid.y);
  return 1.0 - smoothstep(0.0, pxWidth, distToEdge);
}

void main() {
  // Смещение и поворот координат сетки
  vec2 p = v_worldPos - u_gridOffset;
  float c = cos(-u_gridRot);
  float s = sin(-u_gridRot);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);

  vec2 uv = p / max(u_cellUnits, 0.001);
  // Переводим желаемую толщину из экранных пикселей в пространство UV через производную экрана
  vec2 fw = fwidth(uv);
  float pxWidth = max(fw.x, fw.y) * u_lineWidth;

  float alpha = 0.0;

  if (u_gridType == 0) {
    // 1. Вложенная суб-сетка (если subdivisions > 1)
    if (u_subdivisions > 1.0) {
      vec2 subUv = uv * u_subdivisions;
      vec2 subFw = fwidth(subUv);
      float subPxWidth = max(subFw.x, subFw.y) * max(1.0, u_lineWidth * 0.65);
      float subAlpha = computeQuadAlpha(subUv, subPxWidth) * 0.45;
      alpha = max(alpha, subAlpha);
    }
    // 2. Основная сетка
    float mainAlpha = computeQuadAlpha(uv, pxWidth);
    alpha = max(alpha, mainAlpha);
  } else {
    // Гексагональная сетка
    if (u_subdivisions > 1.0) {
      vec2 subUv = uv * u_subdivisions;
      vec2 subFw = fwidth(subUv);
      float subPxWidth = max(subFw.x, subFw.y) * max(1.0, u_lineWidth * 0.65);
      alpha = max(alpha, computeHexAlpha(subUv, subPxWidth) * 0.45);
    }
    alpha = max(alpha, computeHexAlpha(uv, pxWidth));
  }

  if (alpha <= 0.001) discard;
  outColor = vec4(u_color.rgb, u_color.a * alpha);
}
`

const SOLID_VS = `#version 300 es
layout(location = 0) in vec2 a_pos;

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;
uniform vec2 u_rectPos;
uniform vec2 u_rectSize;
uniform float u_rectRot;

out vec2 v_uv;

void main() {
  v_uv = a_pos;
  vec2 halfSize = u_rectSize * 0.5;
  vec2 local = (a_pos - 0.5) * u_rectSize;
  float rc = cos(u_rectRot);
  float rs = sin(u_rectRot);
  vec2 rotatedLocal = vec2(local.x * rc - local.y * rs, local.x * rs + local.y * rc);
  vec2 worldPos = u_rectPos + halfSize + rotatedLocal;

  vec2 rel = worldPos - u_camPos;
  float c = cos(u_camRot);
  float s = sin(u_camRot);
  vec2 rotated = vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
  vec2 ndc = (rotated * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`

const SOLID_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
uniform vec4 u_color;
uniform int u_shape; // 0 = прямоугольник, 1 = правильный гексагон (pointy-top)
uniform vec2 u_rectSize;
uniform float u_cornerRadius;
out vec4 outColor;

void main() {
  if (u_shape == 1) {
    // Переводим UV (0..1) в координаты соты, совпадающие с пропорциями шейдера сетки (ширина 1.0, высота 2/sqrt(3))
    vec2 p = abs(vec2(v_uv.x - 0.5, (v_uv.y - 0.5) * 1.1547005));
    float dist = max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
    if (dist > 0.5) discard;
  }
  float alpha = u_color.a;
  if (u_shape == 0 && u_cornerRadius > 0.0) {
    vec2 halfSize = u_rectSize * 0.5;
    float radius = min(u_cornerRadius, min(halfSize.x, halfSize.y));
    vec2 q = abs((v_uv - 0.5) * u_rectSize) - (halfSize - vec2(radius));
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float aa = max(fwidth(dist), 0.0001);
    alpha *= 1.0 - smoothstep(-aa, aa, dist);
    if (alpha <= 0.001) discard;
  }
  outColor = vec4(u_color.rgb, alpha);
}
`

const SURFACE_FIELD_VS = `#version 300 es
layout(location = 0) in vec2 a_pos; // 0..1

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;
uniform vec2 u_rectPos;
uniform vec2 u_rectSize;
uniform float u_rectRot;

out vec2 v_uv;
out vec2 v_worldPos;
out vec2 v_shadowUV;

void main() {
  v_uv = a_pos;
  vec2 halfSize = u_rectSize * 0.5;
  vec2 local = (a_pos - 0.5) * u_rectSize;
  float rc = cos(u_rectRot);
  float rs = sin(u_rectRot);
  vec2 rotatedLocal = vec2(local.x * rc - local.y * rs, local.x * rs + local.y * rc);
  vec2 worldPos = u_rectPos + halfSize + rotatedLocal;
  v_worldPos = worldPos;

  vec2 rel = worldPos - u_camPos;
  float cc = cos(u_camRot);
  float cs = sin(u_camRot);
  vec2 rotatedCam = vec2(rel.x * cc - rel.y * cs, rel.x * cs + rel.y * cc);
  vec2 ndc = (rotatedCam * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
  v_shadowUV = gl_Position.xy * 0.5 + 0.5;
}
`

const SURFACE_SOLID_VS = `#version 300 es
layout(location = 0) in vec2 a_pos;

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;
uniform vec2 u_rectPos;
uniform vec2 u_rectSize;
uniform float u_rectRot;

out vec2 v_uv;
out vec2 v_worldPos;
out vec2 v_shadowUV;

void main() {
  v_uv = a_pos;
  vec2 halfSize = u_rectSize * 0.5;
  vec2 local = (a_pos - 0.5) * u_rectSize;
  float rc = cos(u_rectRot);
  float rs = sin(u_rectRot);
  vec2 rotatedLocal = vec2(local.x * rc - local.y * rs, local.x * rs + local.y * rc);
  vec2 worldPos = u_rectPos + halfSize + rotatedLocal;
  v_worldPos = worldPos;

  vec2 rel = worldPos - u_camPos;
  float cc = cos(u_camRot);
  float cs = sin(u_camRot);
  vec2 rotatedCam = vec2(rel.x * cc - rel.y * cs, rel.x * cs + rel.y * cc);
  vec2 ndc = (rotatedCam * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
  v_shadowUV = gl_Position.xy * 0.5 + 0.5;
}
`

const SURFACE_LIGHT_GLSL = `
const int MATERIAL_TABLE = 5;
uniform sampler2D u_shadowA;
uniform sampler2D u_detail;
uniform int u_lightCount;
uniform vec3 u_lightColors[3];
uniform vec2 u_lightPositions[3];
uniform float u_lightHeights[3];
uniform float u_lightPowers[3];
uniform float u_ambient;
uniform vec3 u_ambientColor;
uniform float u_cornerRadius;
uniform float u_exposure;
uniform vec2 u_worldSize;

float surfaceShadowAt(int index, vec2 uv) {
  if (index == 0) return texture(u_shadowA, uv).r;
  if (index == 1) return texture(u_shadowA, uv).g;
  if (index == 2) return texture(u_shadowA, uv).b;
  return 0.0;
}

void surfaceMaterial(int material, out float roughness, out float specular, out float metallic) {
  if (material == 0) { roughness = 0.9; specular = 0.18; metallic = 0.0; }
  else if (material == 1) { roughness = 0.93; specular = 0.22; metallic = 0.0; }
  else if (material == 2) { roughness = 0.30; specular = 1.25; metallic = 0.0; }
  else if (material == 3) { roughness = 0.42; specular = 1.0; metallic = 0.0; }
  else if (material == 4) { roughness = 0.88; specular = 0.2; metallic = 0.0; }
  else if (material == MATERIAL_TABLE) { roughness = 0.68; specular = 0.26; metallic = 0.0; }
  else { roughness = 0.22; specular = 1.35; metallic = 0.85; }
}

float tableBevelHardness(int material, float value) {
  return material == MATERIAL_TABLE ? pow(value, 2.2) : value;
}

// Signed distance до скруглённого прямоугольника и его внешняя нормаль в локальных осях.
float roundedRectSdf(vec2 p, vec2 halfSize, float radius) {
  radius = min(max(radius, 0.0), min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - vec2(radius));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

vec2 roundedRectOutwardNormal(vec2 p, vec2 halfSize, float radius) {
  radius = min(max(radius, 0.0), min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - vec2(radius));
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  if (q.x > 0.0 || q.y > 0.0)
    return normalize(max(q, vec2(0.0)) * s);
  return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
}

// Лёгкое приближение PBR: GGX-распределение + Schlick-GGX геометрия + Fresnel.
vec3 shadeSurface(vec3 albedo, vec3 normal, int material, float stampMask, float bevelSheen) {
  float roughness;
  float specularStrength;
  float metallic;
  surfaceMaterial(material, roughness, specularStrength, metallic);

  vec2 detailUv = v_uv * 6.0;
  if (material == 0 || material == MATERIAL_TABLE) detailUv = v_worldPos / 4.0;
  else if (material == 4) detailUv = v_uv * 8.0;
  vec4 detail = texture(u_detail, detailUv);
  if (material == 0) {
    roughness += (detail.r - 0.5) * 0.12;
    albedo *= mix(0.975, 1.025, detail.r);
  } else if (material == MATERIAL_TABLE) {
    roughness += (detail.r - 0.5) * 0.24;
    albedo *= mix(0.955, 1.045, detail.r);
    specularStrength *= mix(0.9, 1.1, detail.r);
  } else if (material == 1) {
    roughness += (detail.g - 0.5) * 0.10;
    albedo *= mix(0.95, 1.04, detail.g);
  } else if (material == 2) {
    roughness += (detail.b - 0.5) * 0.18;
  } else if (material == 3) {
    roughness += (detail.b - 0.5) * 0.08;
  } else if (material == 4) {
    roughness += (detail.g - 0.5) * 0.08;
    albedo *= mix(0.975, 1.03, detail.g);
  } else if (material > 3) {
    roughness += (detail.a - 0.5) * 0.12;
  }

  // Штампы — не «полный металл», а отражающее покрытие поверх печати:
  // диффуз сохраняем, чтобы белые и светлые знаки не темнели без env-map.
  float stampWeight = 1.0 - stampMask;
  if (stampMask > 0.001) {
    roughness = mix(roughness, 0.20, stampMask);
    specularStrength = mix(specularStrength, 2.0, stampMask);
    metallic = mix(metallic, 0.35, stampMask);
  }
  roughness = clamp(roughness, 0.06, 1.0);
  roughness = mix(roughness, 0.2, bevelSheen);
  specularStrength = mix(specularStrength, 1.6, bevelSheen);

  vec3 N = normalize(normal);
  // Слегка псевдоперспективный взгляд: блик чуть ползёт при движении камеры.
  vec3 V = normalize(vec3((v_shadowUV - 0.5) * 0.35, 1.0));
  // Мировая shadow-маска не зависит от камеры: панорама/зум её не перестраивают.
  vec2 shadowCoord = vec2(
    v_worldPos.x / max(u_worldSize.x, 0.0001),
    1.0 - v_worldPos.y / max(u_worldSize.y, 0.0001)
  );
  vec3 diffuseSum = vec3(0.0);
  vec3 specSum = vec3(0.0);
  float a = roughness * roughness;
  float a2 = a * a;
  vec3 F0 = mix(vec3(0.04), albedo, metallic);

  for (int i = 0; i < 3; i++) {
    if (i >= u_lightCount) break;
    vec2 toLight = u_lightPositions[i] - v_worldPos;
    float distanceToLight = length(toLight);
    vec3 L = normalize(vec3(toLight, max(1.0, u_lightHeights[i])));
    float radius = max(2.0, u_lightHeights[i] * 1.9);
    float falloff = clamp(1.0 - distanceToLight / radius, 0.0, 1.0);
    falloff *= falloff;
    // Вне столешницы (аватары, фон) мировая маска не определена: не тянем
    // крайние пиксели CLAMP_TO_EDGE и не даём им ложную тень.
    float shadow = 0.0;
    if (shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0
      && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0)
      shadow = surfaceShadowAt(i, shadowCoord);
    vec3 radiance = u_lightColors[i] * (u_lightPowers[i] * falloff * (1.0 - shadow));
    float NdotL = max(dot(N, L), 0.0);
    diffuseSum += radiance * NdotL;

    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float NdotV = max(dot(N, V), 0.0001);
    float VdotH = max(dot(V, H), 0.0);
    float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
    float D = a2 / (3.14159265 * denom * denom);
    float k = a * 0.5;
    float G = (NdotL / (NdotL * (1.0 - k) + k)) * (NdotV / (NdotV * (1.0 - k) + k));
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
    vec3 spec = D * G * F / max(4.0 * NdotL * NdotV, 0.0001);
    specSum += radiance * specularStrength * spec * NdotL;
  }

  vec3 ambientLight = u_ambientColor * u_ambient;
  vec3 baseLight = ambientLight + diffuseSum;
  vec3 diffuseAlbedo = albedo * (1.0 - metallic * stampWeight);
  vec3 diffuseOut = diffuseAlbedo * (1.0 - exp(-u_exposure * baseLight));
  vec3 metalAmbient = albedo * metallic * ambientLight * 0.6;
  vec3 specOut = 1.0 - exp(-u_exposure * (specSum + metalAmbient));
  return diffuseOut + specOut;
}
`

const BACKGROUND_GLSL = `
uniform vec2 u_worldSize;
uniform float u_tableCornerRadius;
uniform vec3 u_outColor;
uniform float u_ambient;
uniform vec3 u_ambientColor;
uniform int u_lightCount;
uniform vec3 u_lightColors[3];
uniform vec2 u_lightPositions[3];
uniform float u_lightHeights[3];
uniform float u_lightPowers[3];
uniform int u_boxEnabled;
uniform vec2 u_boxCenter;
uniform vec2 u_boxHalfSize;
uniform float u_boxHeight;

const float BACKGROUND_AO_WIDTH = 4.0;
const float BACKGROUND_DARK = 0.55;
const float BACKGROUND_CONTACT_WIDTH = 9.0;
const float BACKGROUND_CONTACT_DARKNESS = 0.42;
const float BACKGROUND_SHADOW_SOFTNESS = 1.8;
const float BACKGROUND_TABLE_HEIGHT = 4.0;
const float BACKGROUND_FLOOR_GAIN = 4.0;

float backgroundRoundedRectSdf(vec2 p, vec2 halfSize, float radius) {
  radius = min(max(radius, 0.0), min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - vec2(radius));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

// Пол комнаты: ambient с контактным AO + прямой свет ламп. Стол — приподнятая
// плоскость, поэтому каждая лампа отбрасывает от него мягкую растянутую тень.
vec3 backgroundWorldColor(vec2 worldPos) {
  float tableRadius = min(max(u_tableCornerRadius, 0.0), min(u_worldSize.x, u_worldSize.y) * 0.5);
  float outsideDist = max(
    backgroundRoundedRectSdf(worldPos - u_worldSize * 0.5, u_worldSize * 0.5, tableRadius),
    0.0
  );
  float ao = smoothstep(0.0, BACKGROUND_AO_WIDTH, outsideDist);
  float ambientLevel = 0.8 + 0.2 * clamp(u_ambient, 0.0, 1.0);
  vec3 base = u_outColor * u_ambientColor * mix(BACKGROUND_DARK, 1.0, ao) * ambientLevel;
  vec3 direct = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    if (i >= u_lightCount) break;
    vec2 toLight = u_lightPositions[i] - worldPos;
    float distanceToLight = length(toLight);
    vec3 L = normalize(vec3(toLight, max(1.0, u_lightHeights[i])));
    float NdotL = max(L.z, 0.0);
    float radius = max(2.0, u_lightHeights[i] * 1.9);
    float falloff = clamp(1.0 - distanceToLight / radius, 0.0, 1.0);
    falloff *= falloff;

    float k = clamp(BACKGROUND_TABLE_HEIGHT / max(1.0, u_lightHeights[i]), 0.0, 0.85);
    vec2 q = mix(worldPos, u_lightPositions[i], k);
    vec2 halfSize = u_worldSize * 0.5;
    vec2 dd = abs(q - halfSize) - halfSize;
    float sd = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
    float visibility = smoothstep(-BACKGROUND_SHADOW_SOFTNESS, BACKGROUND_SHADOW_SOFTNESS, sd);
    if (u_boxEnabled == 1) {
      float bk = clamp(u_boxHeight / max(1.0, u_lightHeights[i]), 0.0, 0.85);
      vec2 boxQ = mix(worldPos, u_lightPositions[i], bk);
      vec2 boxD = abs(boxQ - u_boxCenter) - u_boxHalfSize;
      float boxSd = length(max(boxD, 0.0)) + min(max(boxD.x, boxD.y), 0.0);
      visibility *= smoothstep(-BACKGROUND_SHADOW_SOFTNESS, BACKGROUND_SHADOW_SOFTNESS, boxSd);
    }
    direct += u_lightColors[i] * (u_lightPowers[i] * falloff * NdotL * visibility);
  }
  // Большая мягкая контактная тень стола на полу — не зависит от ламп и не
  // пересчитывается при их движении: умножаем итог, включая вклад источников.
  float contact = 1.0 - smoothstep(0.0, BACKGROUND_CONTACT_WIDTH, outsideDist);
  contact *= contact;
  return (base + u_outColor * direct * BACKGROUND_FLOOR_GAIN) * (1.0 - contact * BACKGROUND_CONTACT_DARKNESS);
}
`

const BACKGROUND_VS = `#version 300 es
layout(location = 0) in vec2 a_pos;

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;

out vec2 v_worldPos;

void main() {
  vec2 rotated = vec2(
    (a_pos.x * 2.0 - 1.0) * u_resolution.x * 0.5 / u_camZoom,
    -(a_pos.y * 2.0 - 1.0) * u_resolution.y * 0.5 / u_camZoom
  );
  float c = cos(u_camRot);
  float s = sin(u_camRot);
  vec2 rel = vec2(rotated.x * c + rotated.y * s, -rotated.x * s + rotated.y * c);
  v_worldPos = u_camPos + rel;
  gl_Position = vec4(a_pos.x * 2.0 - 1.0, a_pos.y * 2.0 - 1.0, 0.0, 1.0);
}
`

const BACKGROUND_FS = `#version 300 es
precision highp float;

in vec2 v_worldPos;
${BACKGROUND_GLSL}

out vec4 outColor;

void main() {
  outColor = vec4(min(backgroundWorldColor(v_worldPos), vec3(1.0)), 1.0);
}
`

const SURFACE_FIELD_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_worldPos;
in vec2 v_shadowUV;

uniform sampler2D u_tex;
uniform sampler2D u_stampMask;
uniform bool u_hasStampMask;
uniform float u_opacity;
uniform int u_tintMode;
uniform vec4 u_tintColor;
uniform vec2 u_texSize;
uniform vec2 u_rectSize;
uniform int u_material;
uniform int u_bevelMode; // 0 = нет, 1 = силуэт из альфы, 2 = прямоугольник
uniform float u_bevelStrength;
uniform float u_bevelWidth;
uniform float u_bevelDarken;
uniform float u_bevelSheen;

${SURFACE_LIGHT_GLSL}

out vec4 outColor;

void main() {
  vec4 texColor = texture(u_tex, v_uv);
  if (u_tintMode == 1 && texColor.a < 0.03) discard;

  vec3 albedo;
  float alpha;
  if (u_tintMode == 1) {
    albedo = u_tintColor.rgb;
    alpha = u_tintColor.a * texColor.a;
  } else {
    albedo = texColor.rgb;
    alpha = texColor.a * u_opacity;
  }
  if (alpha <= 0.001) discard;

  if (u_bevelMode == 2 && u_cornerRadius > 0.0) {
    float cornerDist = roundedRectSdf(
      (v_uv - 0.5) * u_rectSize,
      u_rectSize * 0.5,
      u_cornerRadius
    );
    float aa = max(fwidth(cornerDist), 0.0001);
    alpha *= 1.0 - smoothstep(-aa, aa, cornerDist);
    if (alpha <= 0.001) discard;
  }

  vec3 n = vec3(0.0, 0.0, 1.0);
  float edgeShade = 0.0;
  if (u_bevelMode == 1) {
    // Ширина бевела — доля UV, а не один тексель: иначе на экране он субпиксельный.
    float bevelOffset = 0.014;
    float aL = v_uv.x > bevelOffset ? texture(u_tex, v_uv - vec2(bevelOffset, 0.0)).a : 0.0;
    float aR = v_uv.x < 1.0 - bevelOffset ? texture(u_tex, v_uv + vec2(bevelOffset, 0.0)).a : 0.0;
    float aU = v_uv.y > bevelOffset ? texture(u_tex, v_uv - vec2(0.0, bevelOffset)).a : 0.0;
    float aD = v_uv.y < 1.0 - bevelOffset ? texture(u_tex, v_uv + vec2(0.0, bevelOffset)).a : 0.0;
    vec2 slope = vec2(aL - aR, aU - aD);
    edgeShade = clamp(length(slope), 0.0, 1.0);
    n = normalize(vec3(slope * u_bevelStrength, 1.0));
  } else if (u_bevelMode == 2) {
    vec2 halfSize = u_rectSize * 0.5;
    vec2 localPos = (v_uv - 0.5) * u_rectSize;
    float depth = -roundedRectSdf(localPos, halfSize, u_cornerRadius);
    if (depth > 0.0) {
      float bevel = tableBevelHardness(
        u_material,
        1.0 - smoothstep(0.0, max(u_bevelWidth, 0.0001), depth)
      );
      vec2 outward = roundedRectOutwardNormal(localPos, halfSize, u_cornerRadius);
      edgeShade = bevel;
      n = normalize(vec3(-outward * bevel * u_bevelStrength, 1.0));
    }
  }

  float stampMask = 0.0;
  if (u_hasStampMask)
    stampMask = texture(u_stampMask, v_uv).r;

  albedo *= 1.0 - edgeShade * u_bevelDarken;
  outColor = vec4(shadeSurface(albedo, n, u_material, stampMask, edgeShade * u_bevelSheen), alpha);
}
`

const SURFACE_SOLID_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_worldPos;
in vec2 v_shadowUV;

uniform vec4 u_color;
uniform vec2 u_rectSize;
uniform int u_material;
uniform int u_bevelMode;
uniform float u_bevelStrength;
uniform float u_bevelWidth;
uniform float u_bevelDarken;
uniform float u_bevelSheen;

${SURFACE_LIGHT_GLSL}

out vec4 outColor;

void main() {
  float alpha = u_color.a;
  if (u_bevelMode == 2 && u_cornerRadius > 0.0) {
    float cornerDist = roundedRectSdf(
      (v_uv - 0.5) * u_rectSize,
      u_rectSize * 0.5,
      u_cornerRadius
    );
    float aa = max(fwidth(cornerDist), 0.0001);
    alpha *= 1.0 - smoothstep(-aa, aa, cornerDist);
    if (alpha <= 0.001) discard;
  }

  vec3 n = vec3(0.0, 0.0, 1.0);
  float edgeShade = 0.0;
  if (u_bevelMode == 2) {
    vec2 halfSize = u_rectSize * 0.5;
    vec2 localPos = (v_uv - 0.5) * u_rectSize;
    float depth = -roundedRectSdf(localPos, halfSize, u_cornerRadius);
    if (depth > 0.0) {
      float bevel = tableBevelHardness(
        u_material,
        1.0 - smoothstep(0.0, max(u_bevelWidth, 0.0001), depth)
      );
      vec2 outward = roundedRectOutwardNormal(localPos, halfSize, u_cornerRadius);
      edgeShade = bevel;
      n = normalize(vec3(-outward * bevel * u_bevelStrength, 1.0));
    }
  }
  vec3 albedo = u_color.rgb * (1.0 - edgeShade * u_bevelDarken);
  outColor = vec4(shadeSurface(albedo, n, u_material, 0.0, edgeShade * u_bevelSheen), alpha);
}
`

const CONTACT_SHADOW_VS = `#version 300 es
layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec2 a_center;
layout(location = 2) in vec2 a_size;
layout(location = 3) in vec4 a_shadow; // rotation (rad), padding, corner radius, opacity
layout(location = 4) in float a_fillInside;

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;

out vec2 v_local;
out vec2 v_size;
out float v_padding;
out float v_radius;
out float v_opacity;
out float v_fillInside;

void main() {
  float padding = a_shadow.y;
  vec2 local = (a_pos - 0.5) * (a_size + vec2(padding * 2.0));
  v_local = local;
  v_size = a_size;
  v_padding = padding;
  v_radius = a_shadow.z;
  v_opacity = a_shadow.w;
  v_fillInside = a_fillInside;

  float rc = cos(a_shadow.x);
  float rs = sin(a_shadow.x);
  vec2 rotatedLocal = vec2(local.x * rc - local.y * rs, local.x * rs + local.y * rc);
  vec2 worldPos = a_center + rotatedLocal;
  vec2 rel = worldPos - u_camPos;
  float cc = cos(u_camRot);
  float cs = sin(u_camRot);
  vec2 rotatedCam = vec2(rel.x * cc - rel.y * cs, rel.x * cs + rel.y * cc);
  vec2 ndc = (rotatedCam * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`

const CONTACT_SHADOW_FS = `#version 300 es
precision highp float;

in vec2 v_local;
in vec2 v_size;
in float v_padding;
in float v_radius;
in float v_opacity;
in float v_fillInside;

out vec4 outColor;

void main() {
  vec2 halfSize = v_size * 0.5;
  float radius = min(v_radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(v_local) - (halfSize - vec2(radius));
  float dist = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - radius;
  if (dist <= 0.0 && v_fillInside < 0.5) discard;
  float falloff = 1.0 - smoothstep(0.0, max(v_padding, 0.0001), dist);
  float alpha = falloff * falloff * v_opacity;
  if (alpha <= 0.002) discard;
  outColor = vec4(0.0, 0.0, 0.0, alpha);
}
`

const SHADOW_SAMPLE_VS = `#version 300 es
layout(location = 0) in vec2 a_pos;

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;
uniform vec2 u_center;
uniform vec2 u_size;
uniform float u_rotation;
uniform vec2 u_offset;
uniform float u_expansion;
uniform float u_exponent;
uniform float u_steps;
uniform float u_minDimension;
uniform float u_offsetLength;
uniform float u_ambient;
uniform float u_opacity;
uniform float u_maxBlurLod;

out vec2 v_uv;
out float v_alpha;
out float v_lod;

float shadowTailFade(float t, float ambientPercent) {
  float amb = clamp(ambientPercent / 100.0, 0.0, 1.0);
  if (amb <= 0.0) return 1.0;
  float cut = 1.0 - amb * 0.45;
  float fadeWidth = amb * 0.45 * 0.5;
  float start = cut - fadeWidth;
  float progress = clamp((t - start) / max(fadeWidth, 0.000001), 0.0, 1.0);
  return 1.0 - progress * progress * (3.0 - 2.0 * progress);
}

void main() {
  v_uv = a_pos;
  float denom = max(1.0, u_steps - 1.0);
  float u = float(gl_InstanceID) / denom;
  float t = pow(max(u, 0.0), u_exponent);
  float prevU = max(0.0, u - 1.0 / denom);
  float nextU = min(1.0, u + 1.0 / denom);
  float prevT = pow(prevU, u_exponent);
  float nextT = pow(nextU, u_exponent);
  float localT;
  if (gl_InstanceID == 0) localT = nextT - t;
  else if (gl_InstanceID == int(u_steps + 0.5) - 1) localT = t - prevT;
  else localT = (nextT - prevT) * 0.5;

  float interval = max(0.0001, localT * u_offsetLength);
  float overlap = max(1.0, u_minDimension / interval);
  float baseAlpha = min(0.35, 0.7 / overlap);
  v_alpha = baseAlpha * (1.0 - 0.8 * t) * shadowTailFade(t, u_ambient) * u_opacity;
  v_lod = u_maxBlurLod * pow(t, 1.15);

  float scale = 1.0 + u_expansion * t;
  vec2 local = (a_pos - 0.5) * u_size * scale;
  float c = cos(u_rotation);
  float s = sin(u_rotation);
  vec2 rotatedLocal = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  vec2 worldPos = u_center + u_offset * t + rotatedLocal;

  vec2 rel = worldPos - u_camPos;
  float cc = cos(u_camRot);
  float cs = sin(u_camRot);
  vec2 rotatedCam = vec2(rel.x * cc - rel.y * cs, rel.x * cs + rel.y * cc);
  vec2 ndc = (rotatedCam * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`

const SHADOW_SAMPLE_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
in float v_alpha;
in float v_lod;
uniform sampler2D u_tex;
out vec4 outColor;

void main() {
  if (v_alpha <= 0.0001) discard;
  float a = textureLod(u_tex, v_uv, v_lod).a;
  if (a < 0.03) discard;
  outColor = vec4(1.0, 1.0, 1.0, v_alpha * a);
}
`

const FIELD_VS = `#version 300 es
layout(location = 0) in vec2 a_pos; // 0..1

uniform vec2 u_resolution;
uniform vec2 u_camPos;
uniform float u_camZoom;
uniform float u_camRot;

uniform vec2 u_rectPos;
uniform vec2 u_rectSize;
uniform float u_rectRot; // радианы

out vec2 v_uv;

void main() {
  v_uv = a_pos;

  // Поворачиваем поле вокруг его центра
  vec2 halfSize = u_rectSize * 0.5;
  vec2 local = (a_pos - 0.5) * u_rectSize;
  float rc = cos(u_rectRot);
  float rs = sin(u_rectRot);
  vec2 rotatedLocal = vec2(local.x * rc - local.y * rs, local.x * rs + local.y * rc);
  vec2 worldPos = u_rectPos + halfSize + rotatedLocal;

  // Камера
  vec2 rel = worldPos - u_camPos;
  float cc = cos(u_camRot);
  float cs = sin(u_camRot);
  vec2 rotatedCam = vec2(rel.x * cc - rel.y * cs, rel.x * cs + rel.y * cc);
  vec2 ndc = (rotatedCam * u_camZoom) / (u_resolution * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`

const FIELD_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
uniform sampler2D u_tex;
uniform int u_patternType;
uniform vec2 u_rectSize;
uniform vec2 u_texSize;
uniform vec2 u_tileScale;

uniform int u_tintMode;   // 0 = обычная текстура, 1 = подсветка силуэта
uniform vec4 u_tintColor;
uniform float u_tintLod;
uniform float u_opacity;
uniform float u_cornerRadius;

out vec4 outColor;

void main() {
  vec2 uv = v_uv;
  vec4 texColor = u_tintMode == 1
    ? textureLod(u_tex, uv, u_tintLod)
    : texture(u_tex, uv);

  vec3 rgb;
  float alpha;
  if (u_tintMode == 1) {
    if (texColor.a < 0.03) discard;
    rgb = u_tintColor.rgb;
    alpha = u_tintColor.a * texColor.a;
  } else {
    rgb = texColor.rgb;
    alpha = texColor.a * u_opacity;
  }

  if (u_cornerRadius > 0.0) {
    vec2 halfSize = u_rectSize * 0.5;
    float radius = min(u_cornerRadius, min(halfSize.x, halfSize.y));
    vec2 q = abs((v_uv - 0.5) * u_rectSize) - (halfSize - vec2(radius));
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float aa = max(fwidth(dist), 0.0001);
    alpha *= 1.0 - smoothstep(-aa, aa, dist);
    if (alpha <= 0.001) discard;
  }
  outColor = vec4(rgb, alpha);
}
`

interface SolidUniforms {
  u_resolution: WebGLUniformLocation | null
  u_camPos: WebGLUniformLocation | null
  u_camZoom: WebGLUniformLocation | null
  u_camRot: WebGLUniformLocation | null
  u_rectPos: WebGLUniformLocation | null
  u_rectSize: WebGLUniformLocation | null
  u_color: WebGLUniformLocation | null
  u_shape: WebGLUniformLocation | null
  u_rectRot: WebGLUniformLocation | null
  u_cornerRadius: WebGLUniformLocation | null
}

interface FieldUniforms {
  u_resolution: WebGLUniformLocation | null
  u_camPos: WebGLUniformLocation | null
  u_camZoom: WebGLUniformLocation | null
  u_camRot: WebGLUniformLocation | null
  u_rectPos: WebGLUniformLocation | null
  u_rectSize: WebGLUniformLocation | null
  u_rectRot: WebGLUniformLocation | null
  u_tex: WebGLUniformLocation | null
  u_patternType: WebGLUniformLocation | null
  u_texSize: WebGLUniformLocation | null
  u_tileScale: WebGLUniformLocation | null
  u_tintMode: WebGLUniformLocation | null
  u_tintColor: WebGLUniformLocation | null
  u_tintLod: WebGLUniformLocation | null
  u_opacity: WebGLUniformLocation | null
  u_cornerRadius: WebGLUniformLocation | null
}

interface SurfaceLightUniforms {
  u_shadowA: WebGLUniformLocation | null
  u_detail: WebGLUniformLocation | null
  u_lightCount: WebGLUniformLocation | null
  u_lightColors: WebGLUniformLocation | null
  u_lightPositions: WebGLUniformLocation | null
  u_lightHeights: WebGLUniformLocation | null
  u_lightPowers: WebGLUniformLocation | null
  u_ambient: WebGLUniformLocation | null
  u_ambientColor: WebGLUniformLocation | null
  u_exposure: WebGLUniformLocation | null
  u_worldSize: WebGLUniformLocation | null
}

interface ShadowSampleUniforms {
  u_resolution: WebGLUniformLocation | null
  u_camPos: WebGLUniformLocation | null
  u_camZoom: WebGLUniformLocation | null
  u_camRot: WebGLUniformLocation | null
  u_center: WebGLUniformLocation | null
  u_size: WebGLUniformLocation | null
  u_rotation: WebGLUniformLocation | null
  u_offset: WebGLUniformLocation | null
  u_expansion: WebGLUniformLocation | null
  u_exponent: WebGLUniformLocation | null
  u_steps: WebGLUniformLocation | null
  u_minDimension: WebGLUniformLocation | null
  u_offsetLength: WebGLUniformLocation | null
  u_ambient: WebGLUniformLocation | null
  u_opacity: WebGLUniformLocation | null
  u_maxBlurLod: WebGLUniformLocation | null
  u_tex: WebGLUniformLocation | null
}

interface BackgroundUniforms {
  u_boxEnabled: WebGLUniformLocation | null
  u_boxCenter: WebGLUniformLocation | null
  u_boxHalfSize: WebGLUniformLocation | null
  u_boxHeight: WebGLUniformLocation | null
  u_resolution: WebGLUniformLocation | null
  u_camPos: WebGLUniformLocation | null
  u_camZoom: WebGLUniformLocation | null
  u_camRot: WebGLUniformLocation | null
  u_worldSize: WebGLUniformLocation | null
  u_tableCornerRadius: WebGLUniformLocation | null
  u_outColor: WebGLUniformLocation | null
  u_ambient: WebGLUniformLocation | null
  u_ambientColor: WebGLUniformLocation | null
  u_lightCount: WebGLUniformLocation | null
  u_lightColors: WebGLUniformLocation | null
  u_lightPositions: WebGLUniformLocation | null
  u_lightHeights: WebGLUniformLocation | null
  u_lightPowers: WebGLUniformLocation | null
}

interface ContactShadowUniforms {
  u_resolution: WebGLUniformLocation | null
  u_camPos: WebGLUniformLocation | null
  u_camZoom: WebGLUniformLocation | null
  u_camRot: WebGLUniformLocation | null
}

interface LightFrame {
  count: number
  colors: Float32Array
  positions: Float32Array
  heights: Float32Array
  powers: Float32Array
}

interface SurfaceFieldUniforms extends FieldUniforms, SurfaceLightUniforms {
  u_stampMask: WebGLUniformLocation | null
  u_hasStampMask: WebGLUniformLocation | null
  u_material: WebGLUniformLocation | null
  u_bevelMode: WebGLUniformLocation | null
  u_bevelStrength: WebGLUniformLocation | null
  u_bevelWidth: WebGLUniformLocation | null
  u_bevelDarken: WebGLUniformLocation | null
  u_bevelSheen: WebGLUniformLocation | null
}

interface SurfaceSolidUniforms extends SolidUniforms, SurfaceLightUniforms {
  u_material: WebGLUniformLocation | null
  u_bevelMode: WebGLUniformLocation | null
  u_bevelStrength: WebGLUniformLocation | null
  u_bevelWidth: WebGLUniformLocation | null
  u_bevelDarken: WebGLUniformLocation | null
  u_bevelSheen: WebGLUniformLocation | null
}

interface GridUniforms {
  u_resolution: WebGLUniformLocation | null
  u_camPos: WebGLUniformLocation | null
  u_camZoom: WebGLUniformLocation | null
  u_camRot: WebGLUniformLocation | null
  u_worldSize: WebGLUniformLocation | null

  u_gridType: WebGLUniformLocation | null
  u_cellUnits: WebGLUniformLocation | null
  u_subdivisions: WebGLUniformLocation | null
  u_lineWidth: WebGLUniformLocation | null
  u_gridRot: WebGLUniformLocation | null
  u_gridOffset: WebGLUniformLocation | null
  u_color: WebGLUniformLocation | null
}

interface ShadowTarget {
  texture: WebGLTexture
  framebuffer: WebGLFramebuffer
  width: number
  height: number
}

interface ShadowCaster {
  x: number
  y: number
  width: number
  height: number
  rotation: number
  elevation: number
  texture: CachedTexture
  opacity: number
  isField: boolean
}

interface CachedTexture {
  texture: WebGLTexture
  width: number
  height: number
  /** Уникальный id для сигнатур кэша (объект текстуры в строку не превратить). */
  uid: number
  /** R8-маска покрытия штампов (половинное разрешение) для металлического материала. */
  stampMask?: WebGLTexture | null
}

export interface GhostRenderState {
  activeIds: Set<string>
  delta: { x: number, y: number }
  path: GhostPathPreview | null
  placements?: LinePlacement[] | null
  /** Стопка, которую линейно раскладываем: вместо стопки рисуем её элементы. */
  stackSpreadId?: string | null
}

interface SortedSceneEntities {
  session: TabletopSession
  revision: number
  sourceFields: TabletopSession['fields']
  sourceFrames: TabletopSession['frames']
  sourceStacks: TabletopSession['stacks']
  sourceChips: TabletopSession['chips']
  fields: TabletopSession['fields']
  frames: TabletopSession['frames']
  stacks: TabletopSession['stacks']
  chips: TabletopSession['chips']
}

export interface SelectionRenderState {
  selectedIds: Set<string>
  selectionBox: { start: { x: number, y: number }, end: { x: number, y: number } } | null
  hoveredId?: string | null
  battleTurnChipId?: string | null
  battleHoverChipId?: string | null
}

function hexToRgba(hex: string, alpha = 1): [number, number, number, number] {
  const clean = hex.replace('#', '')
  const num = Number.parseInt(
    clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean,
    16,
  )
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
    alpha,
  ]
}

function contactShadowRadiusRatio(shapeId: string | undefined): number {
  switch (shapeId) {
    case 'circle':
    case 'oval':
    case 'diamond':
    case 'hexagon':
    case 'octagon':
    case 'triangle':
    case 'pentagon':
    case 'star5':
    case 'star6':
      return 0.5
    case 'rounded_square':
      return 0.3
    case 'square':
      return 0.08
    default:
      return 0.12
  }
}

export class GraphicsContext {
  gl: WebGL2RenderingContext
  onAssetMissing?: (assetKey: string) => void
  onContentReady?: () => void
  private solidProgram: WebGLProgram
  private fieldProgram: WebGLProgram
  private gridProgram: WebGLProgram
  private surfaceFieldProgram: WebGLProgram
  private surfaceSolidProgram: WebGLProgram
  private shadowSampleProgram: WebGLProgram
  private backgroundProgram: WebGLProgram
  private contactShadowProgram: WebGLProgram
  private quadVao: WebGLVertexArrayObject
  private quadBuffer: WebGLBuffer | null = null
  private contactShadowVao: WebGLVertexArrayObject
  private contactShadowBuffer: WebGLBuffer
  private solidUniforms: SolidUniforms
  private fieldUniforms: FieldUniforms
  private gridUniforms: GridUniforms
  private surfaceFieldUniforms: SurfaceFieldUniforms
  private surfaceSolidUniforms: SurfaceSolidUniforms
  private shadowSampleUniforms: ShadowSampleUniforms
  private backgroundUniforms: BackgroundUniforms
  private contactShadowUniforms: ContactShadowUniforms

  private textures = new Map<string, CachedTexture>()
  private loadingKeys = new Set<string>()
  private avatarTextures = new Map<string, CachedTexture>()
  private loadingAvatars = new Set<string>()
  private drawingTextures = new Map<string, { texture: WebGLTexture, width: number, height: number }>()
  private drawingMipmapStale = new Set<string>()
  private stackHeightCache = new WeakMap<object, { length: number, height: number }>()
  private sortedSceneCache: SortedSceneEntities | null = null

  private bakedChips = new Map<string, CachedTexture>()
  private bakingKeys = new Set<string>()
  private chipBakeQueue: Array<{ bakeKey: string, svg: string, maskSvg: string | null }> = []
  private activeChipBakes = 0
  private chipBakePumpScheduled = false
  private disposed = false
  private failedBakeKeys = new Set<string>()
  private chipSvgCache = new WeakMap<ChipSideConfig, Map<string, { bakeKey: string, svg: string, maskSvg: string | null }>>()
  private shadowMaskA: ShadowTarget | null = null
  private shadowMaskLocal: ShadowTarget | null = null
  private shadowLocalActive = false
  private shadowMaskSignature: string | null = null
  private nextTextureUid = 1
  private dungeonLightTexture: WebGLTexture | null = null
  private dungeonLightTextureKey = ''
  private materialDetailTexture: WebGLTexture | null = null
  private stagingBoxTexture: CachedTexture | null = null
  private playerRingTexture: CachedTexture | null = null
  private stagingBoxKey: string | null = null

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'low-power',
    })
    if (!gl)
      throw new Error(t('tabletop.webgl2_is_not_supported'))
    this.gl = gl

    // Включаем альфа-смешивание для PNG-текстур полей с прозрачностью
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    this.solidProgram = this.createProgram(SOLID_VS, SOLID_FS)
    this.fieldProgram = this.createProgram(FIELD_VS, FIELD_FS)
    this.gridProgram = this.createProgram(GRID_VS, GRID_FS)
    this.surfaceFieldProgram = this.createProgram(SURFACE_FIELD_VS, SURFACE_FIELD_FS)
    this.surfaceSolidProgram = this.createProgram(SURFACE_SOLID_VS, SURFACE_SOLID_FS)
    this.shadowSampleProgram = this.createProgram(SHADOW_SAMPLE_VS, SHADOW_SAMPLE_FS)
    this.backgroundProgram = this.createProgram(BACKGROUND_VS, BACKGROUND_FS)
    this.contactShadowProgram = this.createProgram(CONTACT_SHADOW_VS, CONTACT_SHADOW_FS)
    this.quadVao = this.createQuadVao()
    this.contactShadowBuffer = gl.createBuffer()!
    this.contactShadowVao = this.createContactShadowVao()

    this.solidUniforms = {
      u_resolution: gl.getUniformLocation(this.solidProgram, 'u_resolution'),
      u_camPos: gl.getUniformLocation(this.solidProgram, 'u_camPos'),
      u_camZoom: gl.getUniformLocation(this.solidProgram, 'u_camZoom'),
      u_camRot: gl.getUniformLocation(this.solidProgram, 'u_camRot'),
      u_rectPos: gl.getUniformLocation(this.solidProgram, 'u_rectPos'),
      u_rectSize: gl.getUniformLocation(this.solidProgram, 'u_rectSize'),
      u_color: gl.getUniformLocation(this.solidProgram, 'u_color'),
      u_shape: gl.getUniformLocation(this.solidProgram, 'u_shape'),
      u_rectRot: gl.getUniformLocation(this.solidProgram, 'u_rectRot'),
      u_cornerRadius: gl.getUniformLocation(this.solidProgram, 'u_cornerRadius'),
    }

    this.fieldUniforms = {
      u_resolution: gl.getUniformLocation(this.fieldProgram, 'u_resolution'),
      u_camPos: gl.getUniformLocation(this.fieldProgram, 'u_camPos'),
      u_camZoom: gl.getUniformLocation(this.fieldProgram, 'u_camZoom'),
      u_camRot: gl.getUniformLocation(this.fieldProgram, 'u_camRot'),
      u_rectPos: gl.getUniformLocation(this.fieldProgram, 'u_rectPos'),
      u_rectSize: gl.getUniformLocation(this.fieldProgram, 'u_rectSize'),
      u_rectRot: gl.getUniformLocation(this.fieldProgram, 'u_rectRot'),
      u_tex: gl.getUniformLocation(this.fieldProgram, 'u_tex'),
      u_patternType: gl.getUniformLocation(this.fieldProgram, 'u_patternType'),
      u_texSize: gl.getUniformLocation(this.fieldProgram, 'u_texSize'),
      u_tileScale: gl.getUniformLocation(this.fieldProgram, 'u_tileScale'),
      u_tintMode: gl.getUniformLocation(this.fieldProgram, 'u_tintMode'),
      u_tintColor: gl.getUniformLocation(this.fieldProgram, 'u_tintColor'),
      u_tintLod: gl.getUniformLocation(this.fieldProgram, 'u_tintLod'),
      u_opacity: gl.getUniformLocation(this.fieldProgram, 'u_opacity'),
      u_cornerRadius: gl.getUniformLocation(this.fieldProgram, 'u_cornerRadius'),
    }
    gl.useProgram(this.fieldProgram)
    gl.uniform1f(this.fieldUniforms.u_opacity, 1)

    this.gridUniforms = {
      u_resolution: gl.getUniformLocation(this.gridProgram, 'u_resolution'),
      u_camPos: gl.getUniformLocation(this.gridProgram, 'u_camPos'),
      u_camZoom: gl.getUniformLocation(this.gridProgram, 'u_camZoom'),
      u_camRot: gl.getUniformLocation(this.gridProgram, 'u_camRot'),
      u_worldSize: gl.getUniformLocation(this.gridProgram, 'u_worldSize'),
      u_gridType: gl.getUniformLocation(this.gridProgram, 'u_gridType'),
      u_cellUnits: gl.getUniformLocation(this.gridProgram, 'u_cellUnits'),
      u_subdivisions: gl.getUniformLocation(this.gridProgram, 'u_subdivisions'),
      u_lineWidth: gl.getUniformLocation(this.gridProgram, 'u_lineWidth'),
      u_gridRot: gl.getUniformLocation(this.gridProgram, 'u_gridRot'),
      u_gridOffset: gl.getUniformLocation(this.gridProgram, 'u_gridOffset'),
      u_color: gl.getUniformLocation(this.gridProgram, 'u_color'),
    }

    this.surfaceFieldUniforms = this.createSurfaceFieldUniforms()
    this.surfaceSolidUniforms = this.createSurfaceSolidUniforms()
    this.shadowSampleUniforms = this.createShadowSampleUniforms()
    this.backgroundUniforms = this.createBackgroundUniforms()
    this.contactShadowUniforms = this.createContactShadowUniforms()
    this.materialDetailTexture = this.createMaterialDetailTexture()
  }

  private createSurfaceFieldUniforms(): SurfaceFieldUniforms {
    const { gl } = this
    const program = this.surfaceFieldProgram
    const loc = (name: string) => gl.getUniformLocation(program, name)
    return {
      u_resolution: loc('u_resolution'),
      u_camPos: loc('u_camPos'),
      u_camZoom: loc('u_camZoom'),
      u_camRot: loc('u_camRot'),
      u_rectPos: loc('u_rectPos'),
      u_rectSize: loc('u_rectSize'),
      u_rectRot: loc('u_rectRot'),
      u_tex: loc('u_tex'),
      u_patternType: loc('u_patternType'),
      u_texSize: loc('u_texSize'),
      u_tileScale: loc('u_tileScale'),
      u_tintMode: loc('u_tintMode'),
      u_tintColor: loc('u_tintColor'),
      u_tintLod: loc('u_tintLod'),
      u_opacity: loc('u_opacity'),
      u_shadowA: loc('u_shadowA'),
      u_detail: loc('u_detail'),
      u_lightCount: loc('u_lightCount'),
      u_lightColors: loc('u_lightColors[0]'),
      u_lightPositions: loc('u_lightPositions[0]'),
      u_lightHeights: loc('u_lightHeights[0]'),
      u_lightPowers: loc('u_lightPowers[0]'),
      u_ambient: loc('u_ambient'),
      u_ambientColor: loc('u_ambientColor'),
      u_cornerRadius: loc('u_cornerRadius'),
      u_exposure: loc('u_exposure'),
      u_worldSize: loc('u_worldSize'),
      u_stampMask: loc('u_stampMask'),
      u_hasStampMask: loc('u_hasStampMask'),
      u_material: loc('u_material'),
      u_bevelMode: loc('u_bevelMode'),
      u_bevelStrength: loc('u_bevelStrength'),
      u_bevelWidth: loc('u_bevelWidth'),
      u_bevelDarken: loc('u_bevelDarken'),
      u_bevelSheen: loc('u_bevelSheen'),
    }
  }

  private createSurfaceSolidUniforms(): SurfaceSolidUniforms {
    const { gl } = this
    const program = this.surfaceSolidProgram
    const loc = (name: string) => gl.getUniformLocation(program, name)
    return {
      u_resolution: loc('u_resolution'),
      u_camPos: loc('u_camPos'),
      u_camZoom: loc('u_camZoom'),
      u_camRot: loc('u_camRot'),
      u_rectPos: loc('u_rectPos'),
      u_rectSize: loc('u_rectSize'),
      u_color: loc('u_color'),
      u_shape: loc('u_shape'),
      u_rectRot: loc('u_rectRot'),
      u_shadowA: loc('u_shadowA'),
      u_detail: loc('u_detail'),
      u_lightCount: loc('u_lightCount'),
      u_lightColors: loc('u_lightColors[0]'),
      u_lightPositions: loc('u_lightPositions[0]'),
      u_lightHeights: loc('u_lightHeights[0]'),
      u_lightPowers: loc('u_lightPowers[0]'),
      u_ambient: loc('u_ambient'),
      u_ambientColor: loc('u_ambientColor'),
      u_cornerRadius: loc('u_cornerRadius'),
      u_exposure: loc('u_exposure'),
      u_worldSize: loc('u_worldSize'),
      u_material: loc('u_material'),
      u_bevelMode: loc('u_bevelMode'),
      u_bevelStrength: loc('u_bevelStrength'),
      u_bevelWidth: loc('u_bevelWidth'),
      u_bevelDarken: loc('u_bevelDarken'),
      u_bevelSheen: loc('u_bevelSheen'),
    }
  }

  private createShadowSampleUniforms(): ShadowSampleUniforms {
    const { gl } = this
    const program = this.shadowSampleProgram
    const loc = (name: string) => gl.getUniformLocation(program, name)
    return {
      u_resolution: loc('u_resolution'),
      u_camPos: loc('u_camPos'),
      u_camZoom: loc('u_camZoom'),
      u_camRot: loc('u_camRot'),
      u_center: loc('u_center'),
      u_size: loc('u_size'),
      u_rotation: loc('u_rotation'),
      u_offset: loc('u_offset'),
      u_expansion: loc('u_expansion'),
      u_exponent: loc('u_exponent'),
      u_steps: loc('u_steps'),
      u_minDimension: loc('u_minDimension'),
      u_offsetLength: loc('u_offsetLength'),
      u_ambient: loc('u_ambient'),
      u_opacity: loc('u_opacity'),
      u_maxBlurLod: loc('u_maxBlurLod'),
      u_tex: loc('u_tex'),
    }
  }

  private createBackgroundUniforms(): BackgroundUniforms {
    const { gl } = this
    const program = this.backgroundProgram
    const loc = (name: string) => gl.getUniformLocation(program, name)
    return {
      u_resolution: loc('u_resolution'),
      u_camPos: loc('u_camPos'),
      u_camZoom: loc('u_camZoom'),
      u_camRot: loc('u_camRot'),
      u_worldSize: loc('u_worldSize'),
      u_tableCornerRadius: loc('u_tableCornerRadius'),
      u_outColor: loc('u_outColor'),
      u_ambient: loc('u_ambient'),
      u_ambientColor: loc('u_ambientColor'),
      u_lightCount: loc('u_lightCount'),
      u_lightColors: loc('u_lightColors[0]'),
      u_lightPositions: loc('u_lightPositions[0]'),
      u_lightHeights: loc('u_lightHeights[0]'),
      u_lightPowers: loc('u_lightPowers[0]'),
      u_boxEnabled: loc('u_boxEnabled'),
      u_boxCenter: loc('u_boxCenter'),
      u_boxHalfSize: loc('u_boxHalfSize'),
      u_boxHeight: loc('u_boxHeight'),
    }
  }

  private createMaterialDetailTexture(): WebGLTexture {
    const { gl } = this
    const data = createMaterialDetailTexture()
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      data.width,
      data.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      data.pixels,
    )
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.bindTexture(gl.TEXTURE_2D, null)
    return texture
  }

  resize(width: number, height: number, dpr: number) {
    const targetW = Math.floor(width * dpr)
    const targetH = Math.floor(height * dpr)
    if (this.gl.canvas.width !== targetW || this.gl.canvas.height !== targetH) {
      this.gl.canvas.width = targetW
      this.gl.canvas.height = targetH
      this.gl.viewport(0, 0, targetW, targetH)
    }
  }

  private getSortedSceneEntities(session: TabletopSession): SortedSceneEntities {
    const cached = this.sortedSceneCache
    if (
      cached
      && cached.session === session
      && cached.revision === session.revision
      && cached.sourceFields === session.fields
      && cached.sourceFrames === session.frames
      && cached.sourceStacks === session.stacks
      && cached.sourceChips === session.chips
    ) {
      return cached
    }
    const byZ = <T extends { zIndex: number }>(items: T[]): T[] => [...items].sort((a, b) => a.zIndex - b.zIndex)
    const next: SortedSceneEntities = {
      session,
      revision: session.revision,
      sourceFields: session.fields,
      sourceFrames: session.frames,
      sourceStacks: session.stacks,
      sourceChips: session.chips,
      fields: byZ(session.fields),
      frames: byZ(session.frames),
      stacks: byZ(session.stacks),
      chips: byZ(session.chips),
    }
    this.sortedSceneCache = next
    return next
  }

  renderScene(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    animation?: TabletopAnimationFrame,
    stagingBoxVisible = false,
    localSlotId: string | null = null,
  ) {
    const { gl } = this
    const transforms = animation?.transforms
    const lightingEnabled = Boolean(session.lighting?.enabled)
    const sortedScene = this.getSortedSceneEntities(session)

    // 1. Внешний мир
    const [r, g, b, a] = hexToRgba(session.outColor)
    gl.clearColor(r, g, b, a)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.bindVertexArray(this.quadVao)

    // Свет на поверхностях: shadow-маски нужны до отрисовки сцены, потому что
    // surface-шейдеры сэмплируют их сами.
    if (lightingEnabled) {
      this.renderBackground(session, camera, cssWidth, cssHeight, stagingBoxVisible)
      this.renderShadowMasks(session, animation, stagingBoxVisible)
      this.applySurfaceLighting(session, camera, cssWidth, cssHeight)
    }

    // 2. Базовая плоскость стола
    if (lightingEnabled) {
      gl.useProgram(this.surfaceSolidProgram)
      gl.uniform2f(this.surfaceSolidUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.surfaceSolidUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.surfaceSolidUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.surfaceSolidUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.surfaceSolidUniforms.u_rectPos, 0, 0)
      gl.uniform2f(this.surfaceSolidUniforms.u_rectSize, session.worldSize.x, session.worldSize.y)
      gl.uniform1f(this.surfaceSolidUniforms.u_rectRot, 0)
      gl.uniform4fv(this.surfaceSolidUniforms.u_color, hexToRgba(session.baseColor))
      gl.uniform1i(this.surfaceSolidUniforms.u_material, MATERIAL_TABLE)
      gl.uniform1i(this.surfaceSolidUniforms.u_bevelMode, 2)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelStrength, TABLE_BEVEL_STRENGTH)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelWidth, TABLE_BEVEL_WIDTH)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelDarken, TABLE_BEVEL_DARKEN)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelSheen, TABLE_BEVEL_SHEEN)
      gl.uniform1f(this.surfaceSolidUniforms.u_cornerRadius, SURFACE_CORNER_RADIUS)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    else {
      gl.useProgram(this.solidProgram)
      gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.solidUniforms.u_rectPos, 0, 0)
      gl.uniform2f(this.solidUniforms.u_rectSize, session.worldSize.x, session.worldSize.y)
      gl.uniform1i(this.solidUniforms.u_shape, 0)
      gl.uniform1f(this.solidUniforms.u_rectRot, 0)
      gl.uniform4fv(this.solidUniforms.u_color, hexToRgba(session.baseColor))
      gl.uniform1f(this.solidUniforms.u_cornerRadius, SURFACE_CORNER_RADIUS)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.uniform1f(this.solidUniforms.u_cornerRadius, 0)
    }

    // После стола всё, что лежит на поле, должно получать маску без вклада
    // полей: иначе проход стирания силуэта-кастера затирает чужие тени на доске.
    if (lightingEnabled && this.shadowLocalActive && this.shadowMaskLocal) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, this.shadowMaskLocal.texture)
      gl.activeTexture(gl.TEXTURE0)
    }

    // 3. Слой полей (сортируем по zIndex). Контактную тень каждого поля
    // рисуем прямо перед ним: так верхнее поле перекрывает тень нижнего.
    if (session.fields.length > 0) {
      for (const field of sortedScene.fields) {
        if (animation?.hiddenIds.has(field.instanceId))
          continue
        this.renderContactShadows(session, camera, cssWidth, cssHeight, animation, field)
        if (lightingEnabled) {
          this.useSurfaceField(camera, cssWidth, cssHeight)
          gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
          gl.uniform1f(this.surfaceFieldUniforms.u_opacity, 1)
        }
        else {
          gl.useProgram(this.fieldProgram)
          gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
          gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
          gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
          gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
          gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
          gl.uniform1f(this.fieldUniforms.u_opacity, 1)
        }
        this.drawField(field, transforms?.get(field.instanceId), lightingEnabled)
      }
    }

    // 4. Оверлей сетки поверх стола и игровых полей
    if (session.grid.enabled && session.grid.opacity > 0) {
      gl.useProgram(this.gridProgram)
      gl.uniform2f(this.gridUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.gridUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.gridUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.gridUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.gridUniforms.u_worldSize, session.worldSize.x, session.worldSize.y)

      gl.uniform1i(this.gridUniforms.u_gridType, session.grid.gridType === 'hex'
        ? 1
        : 0)
      gl.uniform1f(this.gridUniforms.u_cellUnits, session.grid.cellUnits)
      gl.uniform1f(this.gridUniforms.u_subdivisions, session.grid.subdivisions)
      gl.uniform1f(this.gridUniforms.u_lineWidth, session.grid.lineWidth)
      gl.uniform1f(this.gridUniforms.u_gridRot, (session.grid.rotation * Math.PI) / 180)
      gl.uniform2f(this.gridUniforms.u_gridOffset, session.grid.offset.x, session.grid.offset.y)
      gl.uniform4fv(
        this.gridUniforms.u_color,
        hexToRgba(session.grid.color, session.grid.opacity / 100),
      )

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    // 5. Слои рисования поверх стола и сетки, под фишками и стопками.
    if (session.drawing.layers.length > 0 && this.drawingTextures.size > 0) {
      if (lightingEnabled) {
        this.useSurfaceField(camera, cssWidth, cssHeight)
        gl.uniform2f(this.surfaceFieldUniforms.u_rectPos, 0, 0)
        gl.uniform2f(this.surfaceFieldUniforms.u_rectSize, session.worldSize.x, session.worldSize.y)
        gl.uniform1f(this.surfaceFieldUniforms.u_rectRot, 0)
        gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
        gl.uniform1i(this.surfaceFieldUniforms.u_material, MATERIAL_TABLE)
        gl.uniform1i(this.surfaceFieldUniforms.u_hasStampMask, 0)
        gl.uniform1i(this.surfaceFieldUniforms.u_bevelMode, 2)
        gl.uniform1f(this.surfaceFieldUniforms.u_bevelStrength, TABLE_BEVEL_STRENGTH)
        gl.uniform1f(this.surfaceFieldUniforms.u_bevelWidth, TABLE_BEVEL_WIDTH)
        gl.uniform1f(this.surfaceFieldUniforms.u_bevelDarken, TABLE_BEVEL_DARKEN)
        gl.uniform1f(this.surfaceFieldUniforms.u_bevelSheen, TABLE_BEVEL_SHEEN)
        gl.uniform1f(this.surfaceFieldUniforms.u_cornerRadius, SURFACE_CORNER_RADIUS)
        gl.activeTexture(gl.TEXTURE0)
        for (const layer of session.drawing.layers) {
          if (!layer.visible || layer.opacity <= 0)
            continue
          const entry = this.drawingTextures.get(layer.id)
          if (!entry)
            continue
          gl.bindTexture(gl.TEXTURE_2D, entry.texture)
          gl.uniform1i(this.surfaceFieldUniforms.u_tex, 0)
          gl.uniform2f(this.surfaceFieldUniforms.u_texSize, entry.width, entry.height)
          gl.uniform1f(this.surfaceFieldUniforms.u_opacity, Math.min(1, Math.max(0, layer.opacity)))
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
        gl.uniform1f(this.surfaceFieldUniforms.u_opacity, 1)
      }
      else {
        gl.useProgram(this.fieldProgram)
        gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
        gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
        gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
        gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
        gl.uniform2f(this.fieldUniforms.u_rectPos, 0, 0)
        gl.uniform2f(this.fieldUniforms.u_rectSize, session.worldSize.x, session.worldSize.y)
        gl.uniform1f(this.fieldUniforms.u_rectRot, 0)
        gl.uniform1i(this.fieldUniforms.u_patternType, 0)
        gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)
        gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
        gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
        gl.uniform1f(this.fieldUniforms.u_cornerRadius, SURFACE_CORNER_RADIUS)
        gl.activeTexture(gl.TEXTURE0)
        for (const layer of session.drawing.layers) {
          if (!layer.visible || layer.opacity <= 0)
            continue
          const entry = this.drawingTextures.get(layer.id)
          if (!entry)
            continue
          gl.bindTexture(gl.TEXTURE_2D, entry.texture)
          gl.uniform1i(this.fieldUniforms.u_tex, 0)
          gl.uniform2f(this.fieldUniforms.u_texSize, entry.width, entry.height)
          gl.uniform1f(this.fieldUniforms.u_opacity, Math.min(1, Math.max(0, layer.opacity)))
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
        gl.uniform1f(this.fieldUniforms.u_opacity, 1)
        gl.uniform1f(this.fieldUniforms.u_cornerRadius, 0)
      }
    }

    // 5a. Независимые от ламп мягкие контактные тени под объектами.
    this.renderContactShadows(session, camera, cssWidth, cssHeight, animation)

    // 5a+. Свет данжа: над полями/сеткой/рисованием, но под фреймами и фишками.
    this.renderDungeonLightLayer(session, camera, cssWidth, cssHeight)

    // 5b. Фреймы: над полями, сеткой и рисованием, но под фишками и стопками.
    if (session.frames.length > 0) {
      for (const frame of sortedScene.frames) {
        if (animation?.hiddenIds.has(frame.instanceId))
          continue
        this.drawFrame(frame, transforms?.get(frame.instanceId), camera, cssWidth, cssHeight, lightingEnabled)
      }
    }

    // 6. Стэки и фишки
    if (session.chips.length > 0 || session.stacks.length > 0) {
      if (lightingEnabled) {
        this.useSurfaceField(camera, cssWidth, cssHeight)
        gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
        gl.uniform1f(this.surfaceFieldUniforms.u_opacity, 1)
      }
      else {
        gl.useProgram(this.fieldProgram)
        gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
        gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
        gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
        gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
        gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
        gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
      }

      const sortedStacks = sortedScene.stacks
      const sortedChips = sortedScene.chips
      const movingChips: PlacedChip[] = []
      const restingChips: PlacedChip[] = []
      for (const chip of sortedChips) {
        if (animation?.hiddenIds.has(chip.instanceId))
          continue
        if (transforms?.has(chip.instanceId))
          movingChips.push(chip)
        else
          restingChips.push(chip)
      }

      // Одиночные сущности лежат под стопками.
      for (const chip of restingChips)
        this.drawChip(chip, undefined, lightingEnabled)
      for (const stack of sortedStacks) {
        if (animation?.hiddenIds.has(stack.instanceId))
          continue
        this.drawStack(stack, transforms?.get(stack.instanceId), !lightingEnabled, lightingEnabled)
      }
      // Но летящая карта должна проходить поверх стопок.
      for (const chip of movingChips)
        this.drawChip(chip, transforms?.get(chip.instanceId), lightingEnabled)
      for (const ghost of animation?.ghosts ?? []) {
        if (ghost.kind === 'chip')
          this.drawChip(ghost.entity as PlacedChip, ghost.transform, lightingEnabled)
        else
          this.drawStack(ghost.entity as PlacedStack, ghost.transform, !lightingEnabled, lightingEnabled)
      }
    }

    this.drawPlayerTokens(session, camera, cssWidth, cssHeight, lightingEnabled, localSlotId)
  }

  /**
   * Мягкая контактная тень под объектами: SDF-прямоугольник с внешним градиентом.
   * Не зависит от ламп; каждый вызов рисует один instanced-batch. Тени полей
   * вызываются прямо перед своим полем, чтобы соблюдать порядок z-index.
   */
  private renderContactShadows(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    animation?: TabletopAnimationFrame,
    onlyField?: PlacedField,
  ): void {
    const transforms = animation?.transforms
    const hidden = animation?.hiddenIds

    const instanceData: number[] = []
    const pushShadow = (
      centerX: number,
      centerY: number,
      width: number,
      height: number,
      rotationDeg: number,
      radiusRatio = 0.12,
      absoluteRadius?: number,
      bodyInset = 1,
      fillInside = true,
    ) => {
      const minSide = Math.min(width, height)
      if (!(width > 0) || !(height > 0) || minSide <= 0)
        return
      const shadowWidth = width * bodyInset
      const shadowHeight = height * bodyInset
      const shadowMinSide = Math.min(shadowWidth, shadowHeight)
      const padding = Math.min(
        CONTACT_SHADOW_PADDING_MAX,
        Math.max(CONTACT_SHADOW_PADDING_MIN, minSide * CONTACT_SHADOW_PADDING_RATIO),
      )
      instanceData.push(
        centerX,
        centerY,
        shadowWidth,
        shadowHeight,
        (rotationDeg * Math.PI) / 180,
        padding,
        absoluteRadius ?? shadowMinSide * radiusRatio,
        CONTACT_SHADOW_OPACITY,
        fillInside ? 1 : 0,
      )
    }

    const pushFieldShadow = (field: PlacedField) => {
      if (hidden?.has(field.instanceId))
        return
      const transform = transforms?.get(field.instanceId)
      const scale = transform?.scale ?? 1
      const width = field.size.x * scale
      const height = field.size.y * scale * (transform?.scaleY ?? 1)
      const x = transform?.x ?? field.worldPos.x
      const y = transform?.y ?? field.worldPos.y
      pushShadow(
        x + width * 0.5,
        y + height * 0.5,
        width,
        height,
        transform?.rotation ?? field.rotation,
        0,
        SURFACE_CORNER_RADIUS * scale,
        1,
        false,
      )
    }

    if (onlyField) {
      pushFieldShadow(onlyField)
    }
    else {
      for (const frame of session.frames) {
        if (hidden?.has(frame.instanceId))
          continue
        const transform = transforms?.get(frame.instanceId)
        const scale = transform?.scale ?? 1
        const width = frame.size.x * scale * (transform?.scaleX ?? 1)
        const height = frame.size.y * scale * (transform?.scaleY ?? 1)
        const x = transform?.x ?? frame.worldPos.x
        const y = transform?.y ?? frame.worldPos.y
        pushShadow(x + width * 0.5, y + height * 0.5, width, height, transform?.rotation ?? frame.rotation)
      }

      for (const stack of session.stacks) {
        if (hidden?.has(stack.instanceId) || stack.items.length === 0)
          continue
        const transform = transforms?.get(stack.instanceId)
        const scale = transform?.scale ?? 1
        const width = stack.aspectW * stack.scale * scale * (transform?.scaleX ?? 1)
        const height = stack.aspectH * stack.scale * scale * (transform?.scaleY ?? 1)
        const topItem = stack.items[stack.items.length - 1]!
        pushShadow(
          transform?.x ?? stack.worldPos.x,
          transform?.y ?? stack.worldPos.y,
          width,
          height,
          transform?.rotation ?? stack.rotation,
          contactShadowRadiusRatio(topItem.config.front?.base?.shapeId),
          undefined,
          CONTACT_SHADOW_BODY_INSET,
        )
      }

      for (const chip of session.chips) {
        if (hidden?.has(chip.instanceId))
          continue
        const transform = transforms?.get(chip.instanceId)
        const scale = transform?.scale ?? 1
        const width = chip.config.aspectW * chip.config.scale * scale * (transform?.scaleX ?? 1)
        const height = chip.config.aspectH * chip.config.scale * scale * (transform?.scaleY ?? 1)
        pushShadow(
          transform?.x ?? chip.worldPos.x,
          transform?.y ?? chip.worldPos.y,
          width,
          height,
          transform?.rotation ?? chip.rotation,
          contactShadowRadiusRatio(chip.config.front?.base?.shapeId),
          undefined,
          CONTACT_SHADOW_BODY_INSET,
        )
      }

      for (const slot of session.playerSlots) {
        if (!slot.peerId || !slot.worldPos)
          continue
        pushShadow(
          slot.worldPos.x,
          slot.worldPos.y,
          PLAYER_TOKEN_SIZE,
          PLAYER_TOKEN_SIZE,
          slot.rotation ?? 0,
          0.5,
        )
      }
    }

    if (instanceData.length === 0)
      return

    const data = new Float32Array(instanceData)
    const count = instanceData.length / 9

    const { gl } = this
    const u = this.contactShadowUniforms
    gl.bindVertexArray(this.contactShadowVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.contactShadowBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
    gl.useProgram(this.contactShadowProgram)
    gl.uniform2f(u.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(u.u_camPos, camera.x, camera.y)
    gl.uniform1f(u.u_camZoom, camera.zoom)
    gl.uniform1f(u.u_camRot, camera.rotation)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
    gl.bindVertexArray(this.quadVao)
  }

  /** Фоновый градиент: AO-кольцо у стола и слабые вклады ламп. Только при включённом свете. */
  renderBackground(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    stagingBoxVisible = false,
  ): void {
    const { gl } = this
    const u = this.backgroundUniforms
    const frame = this.getLightFrame(session)
    const [r, g, b] = hexToRgba(session.outColor)
    const blendWasEnabled = gl.isEnabled(gl.BLEND)
    gl.useProgram(this.backgroundProgram)
    gl.bindVertexArray(this.quadVao)
    gl.uniform2f(u.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(u.u_camPos, camera.x, camera.y)
    gl.uniform1f(u.u_camZoom, camera.zoom)
    gl.uniform1f(u.u_camRot, camera.rotation)
    gl.uniform2f(u.u_worldSize, session.worldSize.x, session.worldSize.y)
    gl.uniform1f(u.u_tableCornerRadius, SURFACE_CORNER_RADIUS)
    gl.uniform3f(u.u_outColor, r, g, b)
    const [ambientR, ambientG, ambientB] = hexToRgba(session.lighting.ambientColor ?? '#ffffff')
    gl.uniform1f(u.u_ambient, session.lighting.ambient / 100)
    gl.uniform3f(u.u_ambientColor, ambientR, ambientG, ambientB)
    gl.uniform1i(u.u_lightCount, frame.count)
    gl.uniform3fv(u.u_lightColors, frame.colors)
    gl.uniform2fv(u.u_lightPositions, frame.positions)
    gl.uniform1fv(u.u_lightHeights, frame.heights)
    gl.uniform1fv(u.u_lightPowers, frame.powers)
    const boxRect = stagingBoxVisible
      ? getStagingRect(session)
      : null
    if (boxRect) {
      gl.uniform1i(u.u_boxEnabled, 1)
      gl.uniform2f(u.u_boxCenter, boxRect.x + boxRect.width * 0.5, boxRect.y + boxRect.height * 0.5)
      gl.uniform2f(u.u_boxHalfSize, boxRect.width * 0.5, boxRect.height * 0.5)
      gl.uniform1f(u.u_boxHeight, BACKGROUND_TABLE_HEIGHT + STAGING_BOX_ELEVATION)
    }
    else {
      gl.uniform1i(u.u_boxEnabled, 0)
    }
    gl.disable(gl.BLEND)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (blendWasEnabled)
      gl.enable(gl.BLEND)
  }

  private getStagingBoxTexture(session: TabletopSession): CachedTexture | null {
    const rect = getStagingRect(session)
    if (!rect)
      return null
    const config = normalizeStagingConfig(session.staging)
    const decorated = isStagingBoxDecorVisible(rect)
    const label = decorated ? config.label : ''
    const key = `${rect.width}|${rect.height}|${config.boxColor}|${config.borderColor}|${decorated ? 1 : 0}|${label}`
    if (this.stagingBoxTexture && this.stagingBoxKey === key)
      return this.stagingBoxTexture
    if (this.stagingBoxTexture)
      this.gl.deleteTexture(this.stagingBoxTexture.texture)
    if (this.playerRingTexture)
      this.gl.deleteTexture(this.playerRingTexture.texture)
    this.playerRingTexture = null
    this.stagingBoxTexture = this.bakeStagingBoxTexture(rect, config.boxColor, config.borderColor, decorated, label)
    this.stagingBoxKey = key
    return this.stagingBoxTexture
  }

  private bakeStagingBoxTexture(
    rect: StagingRect,
    boxColor: string,
    designColor: string,
    decorated: boolean,
    label: string,
  ): CachedTexture {
    const pxPerWorld = 32
    let width = Math.max(4, Math.round(rect.width * pxPerWorld))
    let height = Math.max(4, Math.round(rect.height * pxPerWorld))
    const downscale = Math.min(1, 1024 / Math.max(width, height))
    width = Math.max(2, Math.round(width * downscale))
    height = Math.max(2, Math.round(height * downscale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = boxColor
    ctx.fillRect(0, 0, width, height)

    if (decorated) {
      const unit = Math.min(width / rect.width, height / rect.height)
      const shortSide = Math.min(rect.width, rect.height)
      const outerInset = Math.min(0.55, shortSide * 0.18) * unit
      ctx.strokeStyle = designColor
      ctx.lineWidth = Math.max(1, 0.12 * unit)
      ctx.strokeRect(outerInset, outerInset, width - outerInset * 2, height - outerInset * 2)

      const bracketInset = outerInset + Math.min(0.45, shortSide * 0.1) * unit
      const arm = Math.min(1.4, shortSide * 0.22) * unit
      const x0 = bracketInset
      const y0 = bracketInset
      const x1 = width - bracketInset
      const y1 = height - bracketInset
      ctx.lineWidth = Math.max(1, 0.18 * unit)
      const corner = (x: number, y: number, sx: number, sy: number) => {
        ctx.beginPath()
        ctx.moveTo(x, y + arm * sy)
        ctx.lineTo(x, y)
        ctx.lineTo(x + arm * sx, y)
        ctx.stroke()
      }
      corner(x0, y0, 1, 1)
      corner(x1, y0, -1, 1)
      corner(x0, y1, 1, -1)
      corner(x1, y1, -1, -1)

      if (label) {
        ctx.fillStyle = designColor
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        let fontSize = Math.min(height * 0.16, width * 0.24, 96)
        do {
          ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`
          if (ctx.measureText(label).width <= width * 0.78)
            break
          fontSize *= 0.92
        } while (fontSize > 8)
        ctx.fillText(label, width * 0.5, height * 0.5)
      }
    }

    const { gl } = this
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return {
      texture,
      width,
      height,
      uid: this.nextTextureUid++,
    }
  }

  /** Непрозрачная коробка staging-зоны поверх всего — только для не-мастера. */
  renderStagingBox(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
  ): void {
    const rect = getStagingRect(session)
    if (!rect)
      return
    const cached = this.getStagingBoxTexture(session)
    if (!cached)
      return
    const { gl } = this
    const lit = Boolean(session.lighting?.enabled)
    const blendWasEnabled = gl.isEnabled(gl.BLEND)
    gl.bindVertexArray(this.quadVao)
    if (lit) {
      this.useSurfaceField(camera, cssWidth, cssHeight)
      gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
      gl.uniform1f(this.surfaceFieldUniforms.u_opacity, 1)
    }
    else {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
      gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
      gl.uniform1i(this.fieldUniforms.u_tintLod, 0)
    }

    const u = lit ? this.surfaceFieldUniforms : this.fieldUniforms
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(u.u_tex, 0)
    gl.uniform2f(u.u_rectPos, rect.x, rect.y)
    gl.uniform2f(u.u_rectSize, rect.width, rect.height)
    gl.uniform1f(u.u_rectRot, 0)
    gl.uniform2f(u.u_texSize, cached.width, cached.height)
    gl.uniform1i(u.u_patternType, 0)
    gl.uniform2f(u.u_tileScale, 1, 1)
    gl.uniform1i(u.u_tintMode, 0)
    gl.uniform1i(u.u_tintLod, 0)
    gl.uniform1f(u.u_opacity, 1)

    if (lit) {
      gl.uniform1i(this.surfaceFieldUniforms.u_material, MATERIAL_MATTE)
      gl.uniform1i(this.surfaceFieldUniforms.u_hasStampMask, 0)
      gl.uniform1i(this.surfaceFieldUniforms.u_bevelMode, 2)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelStrength, STAGING_BOX_BEVEL_STRENGTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelWidth, STAGING_BOX_BEVEL_WIDTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelDarken, STAGING_BOX_BEVEL_DARKEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelSheen, STAGING_BOX_BEVEL_SHEEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_cornerRadius, 0)
    }

    gl.disable(gl.BLEND)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (blendWasEnabled)
      gl.enable(gl.BLEND)
  }

  /** Рамка staging-зоны: видна только мастеру. */
  renderStagingBorder(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
  ): void {
    const rect = getStagingRect(session)
    if (!rect)
      return
    const config = normalizeStagingConfig(session.staging)
    if (config.borderWidth <= 0)
      return
    const opacity = Math.max(0, Math.min(1, config.borderOpacity / 100))
    if (opacity <= 0)
      return
    const thickness = Math.min(
      config.borderWidth / Math.max(camera.zoom, 0.0001),
      Math.min(rect.width, rect.height) / 2,
    )
    if (thickness <= 0)
      return

    const { gl } = this
    const blendWasEnabled = gl.isEnabled(gl.BLEND)
    gl.useProgram(this.solidProgram)
    gl.bindVertexArray(this.quadVao)
    gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
    gl.uniform1f(this.solidUniforms.u_rectRot, 0)
    gl.uniform1i(this.solidUniforms.u_shape, 0)
    gl.uniform4fv(this.solidUniforms.u_color, hexToRgba(config.borderColor, opacity))
    if (!blendWasEnabled)
      gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    const drawRect = (x: number, y: number, width: number, height: number) => {
      gl.uniform2f(this.solidUniforms.u_rectPos, x, y)
      gl.uniform2f(this.solidUniforms.u_rectSize, width, height)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    drawRect(rect.x, rect.y, rect.width, thickness)
    drawRect(rect.x, rect.y + rect.height - thickness, rect.width, thickness)
    drawRect(rect.x, rect.y, thickness, rect.height)
    drawRect(rect.x + rect.width - thickness, rect.y, thickness, rect.height)

    if (!blendWasEnabled)
      gl.disable(gl.BLEND)
  }

  private disposeShadowTarget(target: ShadowTarget | null) {
    if (!target)
      return
    this.gl.deleteFramebuffer(target.framebuffer)
    this.gl.deleteTexture(target.texture)
  }

  private createShadowTarget(width: number, height: number): ShadowTarget {
    const { gl } = this
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

    const framebuffer = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, null)
    return { texture, framebuffer, width, height }
  }

  private ensureShadowTarget(width: number, height: number): ShadowTarget {
    const matches = Boolean(
      this.shadowMaskA
      && this.shadowMaskA.width === width
      && this.shadowMaskA.height === height,
    )
    if (!matches) {
      this.disposeShadowTarget(this.shadowMaskA)
      this.shadowMaskA = this.createShadowTarget(width, height)
      this.shadowMaskSignature = null
    }
    return this.shadowMaskA!
  }

  private getStackHeightCached(stack: PlacedStack): number {
    const cached = this.stackHeightCache.get(stack.items)
    if (cached && cached.length === stack.items.length)
      return cached.height
    const height = getStackHeight(stack.items)
    this.stackHeightCache.set(stack.items, { length: stack.items.length, height })
    return height
  }

  private collectShadowCasters(
    session: TabletopSession,
    animation?: TabletopAnimationFrame,
    stagingBoxVisible = false,
  ): ShadowCaster[] {
    const casters: ShadowCaster[] = []
    const transforms = animation?.transforms
    const hidden = animation?.hiddenIds

    const pushCaster = (
      x: number,
      y: number,
      width: number,
      height: number,
      rotation: number,
      elevation: number,
      texture: CachedTexture | null,
      opacity = 1,
      isField = false,
    ) => {
      if (width <= 0 || height <= 0 || elevation <= 0 || !texture)
        return
      casters.push({
        x,
        y,
        width,
        height,
        rotation,
        elevation,
        texture,
        opacity,
        isField,
      })
    }

    for (const stack of session.stacks) {
      if (hidden?.has(stack.instanceId) || stack.items.length === 0)
        continue
      const transform = transforms?.get(stack.instanceId)
      const topItem = stack.items[stack.items.length - 1]!
      const isFlipped = transform?.isFlipped ?? stack.isFlipped
      const activeSide = isFlipped && topItem.backConfig
        ? topItem.backConfig
        : topItem.config.front
      const texture = this.getOrBakeChipTextureFor(activeSide, stack.aspectW, stack.aspectH)
      const scale = transform?.scale ?? 1
      pushCaster(
        transform?.x ?? stack.worldPos.x,
        transform?.y ?? stack.worldPos.y,
        stack.aspectW * stack.scale * scale * (transform?.scaleX ?? 1),
        stack.aspectH * stack.scale * scale * (transform?.scaleY ?? 1),
        transform?.rotation ?? stack.rotation,
        this.getStackHeightCached(stack) + (transform?.z ?? 0),
        texture,
      )
    }

    for (const slot of session.playerSlots) {
      if (!slot.peerId || !slot.worldPos)
        continue
      const texture = this.getOrRequestAvatarTexture(slot.avatarId || 'dog')
      if (!texture)
        continue
      pushCaster(
        slot.worldPos.x,
        slot.worldPos.y,
        PLAYER_TOKEN_SIZE,
        PLAYER_TOKEN_SIZE,
        slot.rotation ?? 0,
        PLAYER_AVATAR_ELEVATION,
        texture,
      )
    }

    if (stagingBoxVisible) {
      const rect = getStagingRect(session)
      const texture = rect
        ? this.getStagingBoxTexture(session)
        : null
      if (rect && texture) {
        pushCaster(
          rect.x + rect.width * 0.5,
          rect.y + rect.height * 0.5,
          rect.width,
          rect.height,
          0,
          STAGING_BOX_ELEVATION,
          texture,
        )
      }
    }

    for (const field of session.fields) {
      if (hidden?.has(field.instanceId))
        continue
      const texture = this.getOrRequestTexture(field.fieldAssetKey)
      if (!texture)
        continue
      const transform = transforms?.get(field.instanceId)
      const scale = transform?.scale ?? 1
      const width = field.size.x * scale
      const height = field.size.y * scale * (transform?.scaleY ?? 1)
      pushCaster(
        (transform?.x ?? field.worldPos.x) + width * 0.5,
        (transform?.y ?? field.worldPos.y) + height * 0.5,
        width,
        height,
        transform?.rotation ?? field.rotation,
        getEntityHeight('field') + (transform?.z ?? 0),
        texture,
        FIELD_SHADOW_OPACITY,
        true,
      )
    }

    for (const chip of session.chips) {
      if (hidden?.has(chip.instanceId))
        continue
      const transform = transforms?.get(chip.instanceId)
      if (!transform)
        continue
      const isFlipped = transform.isFlipped ?? chip.isFlipped
      const activeSide = isFlipped && chip.backConfig
        ? chip.backConfig
        : chip.config.front
      const texture = this.getOrBakeChipTextureFor(
        activeSide,
        chip.config.aspectW,
        chip.config.aspectH,
      )
      const scale = transform.scale ?? 1
      pushCaster(
        transform.x ?? chip.worldPos.x,
        transform.y ?? chip.worldPos.y,
        chip.config.aspectW * chip.config.scale * scale * (transform.scaleX ?? 1),
        chip.config.aspectH * chip.config.scale * scale * (transform.scaleY ?? 1),
        transform.rotation ?? chip.rotation,
        getEntityHeight(chip.entityType) + (transform.z ?? 0),
        texture,
      )
    }

    for (const ghost of animation?.ghosts ?? []) {
      const transform = ghost.transform
      const scale = transform.scale ?? 1
      if (ghost.kind === 'chip') {
        const chip = ghost.entity as PlacedChip
        const isFlipped = transform.isFlipped ?? chip.isFlipped
        const activeSide = isFlipped && chip.backConfig
          ? chip.backConfig
          : chip.config.front
        const texture = this.getOrBakeChipTextureFor(
          activeSide,
          chip.config.aspectW,
          chip.config.aspectH,
        )
        pushCaster(
          transform.x ?? chip.worldPos.x,
          transform.y ?? chip.worldPos.y,
          chip.config.aspectW * chip.config.scale * scale * (transform.scaleX ?? 1),
          chip.config.aspectH * chip.config.scale * scale * (transform.scaleY ?? 1),
          transform.rotation ?? chip.rotation,
          getEntityHeight(chip.entityType) + (transform.z ?? 0),
          texture,
        )
      }
      else {
        const stack = ghost.entity as PlacedStack
        if (stack.items.length === 0)
          continue
        const topItem = stack.items[stack.items.length - 1]!
        const isFlipped = transform.isFlipped ?? stack.isFlipped
        const activeSide = isFlipped && topItem.backConfig
          ? topItem.backConfig
          : topItem.config.front
        const texture = this.getOrBakeChipTextureFor(activeSide, stack.aspectW, stack.aspectH)
        pushCaster(
          transform.x ?? stack.worldPos.x,
          transform.y ?? stack.worldPos.y,
          stack.aspectW * stack.scale * scale * (transform.scaleX ?? 1),
          stack.aspectH * stack.scale * scale * (transform.scaleY ?? 1),
          transform.rotation ?? stack.rotation,
          this.getStackHeightCached(stack) + (transform.z ?? 0),
          texture,
        )
      }
    }

    return casters
  }

  private bindShadowTexture(caster: ShadowCaster) {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, caster.texture.texture)
    gl.uniform1i(this.fieldUniforms.u_tex, 0)
    gl.uniform2f(this.fieldUniforms.u_texSize, caster.texture.width, caster.texture.height)
    gl.uniform1i(this.fieldUniforms.u_patternType, 0)
    gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)
  }

  private setShadowRect(caster: ShadowCaster, centerX: number, centerY: number, scale: number) {
    const { gl } = this
    gl.uniform2f(
      this.fieldUniforms.u_rectPos,
      centerX - caster.width * scale * 0.5,
      centerY - caster.height * scale * 0.5,
    )
    gl.uniform2f(
      this.fieldUniforms.u_rectSize,
      caster.width * scale,
      caster.height * scale,
    )
    gl.uniform1f(this.fieldUniforms.u_rectRot, (caster.rotation * Math.PI) / 180)
  }

  private drawShadowForLight(
    caster: ShadowCaster,
    light: TabletopSession['lighting']['lights'][number],
    sampleCount: number,
    ambientPercent: number,
    worldWidth: number,
    worldHeight: number,
  ) {
    const { gl } = this
    const { stretch, expansion } = getShadowProjection(caster.elevation, light.height, light.power)
    const offsetX = (caster.x - light.x) * stretch
    const offsetY = (caster.y - light.y) * stretch
    const offsetLength = Math.hypot(offsetX, offsetY)
    if (offsetLength < 0.04)
      return
    // Тень вне прямоугольника мира некому показать — не тратим на неё сэмплы.
    const shadowReach = Math.hypot(caster.width, caster.height) * 0.5 * (1 + expansion)
      + offsetLength
    if (
      caster.x + shadowReach < 0
      || caster.y + shadowReach < 0
      || caster.x - shadowReach > worldWidth
      || caster.y - shadowReach > worldHeight
    ) {
      return
    }

    const steps = Number.isFinite(sampleCount)
      ? Math.max(2, Math.round(sampleCount))
      : DEFAULT_SHADOW_SAMPLES
    const maxBlurLod = Math.min(
      SHADOW_BLUR_MAX_LOD,
      Math.max(0, Math.log2(Math.min(caster.texture.width, caster.texture.height) / 48))
      + SHADOW_BLUR_EXTRA_LOD,
    )
    const minDimension = Math.min(caster.width, caster.height)
    // Чем длиннее тень, тем равномернее раскладываем сэмплы вдоль неё:
    // у контакта сгущение всё ещё полезнее, но на длинном хвосте оно давало ступени.
    const sampleExponent = Math.max(
      SHADOW_SAMPLE_EXPONENT_MIN,
      SHADOW_SAMPLE_EXPONENT_MAX
      - SHADOW_SAMPLE_EXPONENT_REDUCTION * Math.min(1, stretch / SHADOW_LENGTH_SCALE),
    )

    // Один instanced-draw на кастера и лампу: индекс инстанса — номер сэмпла.
    const u = this.shadowSampleUniforms
    gl.uniform2f(u.u_center, caster.x, caster.y)
    gl.uniform2f(u.u_size, caster.width, caster.height)
    gl.uniform1f(u.u_rotation, (caster.rotation * Math.PI) / 180)
    gl.uniform2f(u.u_offset, offsetX, offsetY)
    gl.uniform1f(u.u_expansion, expansion)
    gl.uniform1f(u.u_exponent, sampleExponent)
    gl.uniform1f(u.u_steps, steps)
    gl.uniform1f(u.u_minDimension, minDimension)
    gl.uniform1f(u.u_offsetLength, offsetLength)
    gl.uniform1f(u.u_ambient, ambientPercent)
    gl.uniform1f(u.u_opacity, caster.opacity)
    gl.uniform1f(u.u_maxBlurLod, maxBlurLod)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, caster.texture.texture)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, steps)
  }

  private renderShadowMasks(
    session: TabletopSession,
    animation?: TabletopAnimationFrame,
    stagingBoxVisible = false,
  ) {
    const targetSize = getShadowWorldResolution(session.worldSize)
    const target = this.ensureShadowTarget(targetSize.width, targetSize.height)
    const casters = this.collectShadowCasters(session, animation, stagingBoxVisible)
    const activeLights = session.lighting.lights
      .filter(light => light.enabled && light.power > 0)
      .slice(0, TABLETOP_MAX_LIGHTS)
    const fieldCasters = casters.filter(caster => caster.isField)
    const localCasters = casters.filter(caster => !caster.isField)
    const hasFields = fieldCasters.length > 0
    let localTarget: ShadowTarget | null = null
    if (hasFields) {
      if (
        !this.shadowMaskLocal
        || this.shadowMaskLocal.width !== targetSize.width
        || this.shadowMaskLocal.height !== targetSize.height
      ) {
        this.disposeShadowTarget(this.shadowMaskLocal)
        this.shadowMaskLocal = this.createShadowTarget(targetSize.width, targetSize.height)
      }
      localTarget = this.shadowMaskLocal
    }
    this.shadowLocalActive = Boolean(localTarget)

    const signature = this.buildShadowMaskSignature(
      casters,
      activeLights,
      session.lighting.shadowSamples,
      session.lighting.ambient,
      session.worldSize,
      target.width,
      target.height,
    )
    if (signature === this.shadowMaskSignature)
      return
    this.shadowMaskSignature = signature

    if (hasFields && localTarget) {
      // Один раз считаем всех не-полевых кастеров — эта маска идёт поверхностям
      // на поле. Копируем её и добавляем только тени полей для стола: так
      // не-полевые кастеры не считаются дважды.
      this.renderShadowMaskFor(localTarget, localCasters, activeLights, session)
      this.copyShadowMask(localTarget, target)
      this.renderShadowMaskFor(target, fieldCasters, activeLights, session, false, false)
    }
    else {
      this.renderShadowMaskFor(target, casters, activeLights, session)
    }
  }

  private copyShadowMask(from: ShadowTarget, to: ShadowTarget): void {
    const { gl } = this
    gl.colorMask(true, true, true, true)
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.framebuffer)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.framebuffer)
    gl.blitFramebuffer(
      0,
      0,
      from.width,
      from.height,
      0,
      0,
      to.width,
      to.height,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  private renderShadowMaskFor(
    target: ShadowTarget,
    casters: ShadowCaster[],
    activeLights: TabletopSession['lighting']['lights'],
    session: TabletopSession,
    clear = true,
    clearSilhouettes = true,
  ) {
    const { gl } = this
    gl.colorMask(true, true, true, true)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
    gl.viewport(0, 0, target.width, target.height)
    if (clear) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }

    gl.useProgram(this.shadowSampleProgram)
    gl.bindVertexArray(this.quadVao)
    // Ортографическая проекция всего мира в текстуру маски — без участия камеры.
    gl.uniform2f(this.shadowSampleUniforms.u_resolution, session.worldSize.x, session.worldSize.y)
    gl.uniform2f(this.shadowSampleUniforms.u_camPos, session.worldSize.x * 0.5, session.worldSize.y * 0.5)
    gl.uniform1f(this.shadowSampleUniforms.u_camZoom, 1)
    gl.uniform1f(this.shadowSampleUniforms.u_camRot, 0)
    gl.uniform1i(this.shadowSampleUniforms.u_tex, 0)
    gl.enable(gl.BLEND)
    gl.blendEquation(gl.FUNC_ADD)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)

    const pixelsPerUnit = target.width / Math.max(session.worldSize.x, 0.0001)
    const visibleCasters = casters.filter(caster =>
      Math.min(caster.width, caster.height) * pixelsPerUnit >= 1.5,
    )

    for (let i = 0; i < activeLights.length; i++) {
      if (i === 0)
        gl.colorMask(true, false, false, false)
      else if (i === 1)
        gl.colorMask(false, true, false, false)
      else
        gl.colorMask(false, false, true, false)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)

      for (const caster of visibleCasters) {
        this.drawShadowForLight(
          caster,
          activeLights[i]!,
          session.lighting.shadowSamples,
          session.lighting.ambient,
          session.worldSize.x,
          session.worldSize.y,
        )
      }
    }

    // Кастеры не получают собственную тень. Очищаем только их силуэт, а не
    // весь прямоугольник, чтобы не стирать тени в прозрачных углах фигур.
    if (clearSilhouettes && visibleCasters.length > 0) {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, session.worldSize.x, session.worldSize.y)
      gl.uniform2f(this.fieldUniforms.u_camPos, session.worldSize.x * 0.5, session.worldSize.y * 0.5)
      gl.uniform1f(this.fieldUniforms.u_camZoom, 1)
      gl.uniform1f(this.fieldUniforms.u_camRot, 0)
      gl.uniform1i(this.fieldUniforms.u_tintMode, 1)
      gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
      gl.disable(gl.BLEND)
      gl.colorMask(true, true, true, true)
      gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
      gl.uniform4f(this.fieldUniforms.u_tintColor, 0, 0, 0, 0)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
      for (const caster of visibleCasters) {
        this.bindShadowTexture(caster)
        this.setShadowRect(caster, caster.x, caster.y, 1)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }

    gl.colorMask(true, true, true, true)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.activeTexture(gl.TEXTURE0)
  }

  private buildShadowMaskSignature(
    casters: ShadowCaster[],
    activeLights: TabletopSession['lighting']['lights'],
    sampleCount: number,
    ambientPercent: number,
    worldSize: TabletopSession['worldSize'],
    targetWidth: number,
    targetHeight: number,
  ): string {
    const lightPart = activeLights
      .map(light => `${light.id}:${light.x},${light.y},${light.height},${light.power}`)
      .join(';')
    const casterPart = casters
      .map(caster => [
        caster.x,
        caster.y,
        caster.width,
        caster.height,
        caster.rotation,
        caster.elevation,
        caster.texture.uid,
        caster.isField ? 1 : 0,
      ].join(','))
      .join(';')
    return [
      worldSize.x,
      worldSize.y,
      targetWidth,
      targetHeight,
      sampleCount,
      ambientPercent,
      lightPart,
      casterPart,
    ].join('|')
  }

  private useSurfaceField(camera: Camera2D, cssWidth: number, cssHeight: number): void {
    const { gl } = this
    gl.useProgram(this.surfaceFieldProgram)
    gl.uniform2f(this.surfaceFieldUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.surfaceFieldUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.surfaceFieldUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.surfaceFieldUniforms.u_camRot, camera.rotation)
  }

  private getLightFrame(session: TabletopSession): LightFrame {
    const activeLights = session.lighting.lights
      .filter(light => light.enabled && light.power > 0)
      .slice(0, TABLETOP_MAX_LIGHTS)
    const count = activeLights.length
    const colors = new Float32Array(TABLETOP_MAX_LIGHTS * 3)
    const positions = new Float32Array(TABLETOP_MAX_LIGHTS * 2)
    const heights = new Float32Array(TABLETOP_MAX_LIGHTS)
    const powers = new Float32Array(TABLETOP_MAX_LIGHTS)
    // Мерцание обновляем шагами по 30 Гц, даже если кадры рисуются чаще
    // (например, при движении камеры или анимации).
    const time = Math.floor(performance.now() / LIGHT_FLICKER_REFRESH_MS)
      * LIGHT_FLICKER_REFRESH_MS / 1000
    for (let i = 0; i < count; i++) {
      const light = activeLights[i]!
      const [r, g, b] = hexToRgba(light.color)
      const flicker = getLightFlickerMultiplier(light, time)
      colors[i * 3] = r * flicker
      colors[i * 3 + 1] = g * flicker
      colors[i * 3 + 2] = b * flicker
      positions[i * 2] = light.x
      positions[i * 2 + 1] = light.y
      heights[i] = light.height
      powers[i] = light.power / 100
    }
    return {
      count,
      colors,
      positions,
      heights,
      powers,
    }
  }

  private applySurfaceLighting(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
  ) {
    const { gl } = this
    const lighting = session.lighting
    const frame = this.getLightFrame(session)

    const [ambientR, ambientG, ambientB] = hexToRgba(lighting.ambientColor ?? '#ffffff')
    const applyLights = (u: SurfaceLightUniforms): void => {
      gl.uniform1i(u.u_shadowA, 1)
      gl.uniform1i(u.u_detail, 2)
      gl.uniform1i(u.u_lightCount, frame.count)
      gl.uniform3fv(u.u_lightColors, frame.colors)
      gl.uniform2fv(u.u_lightPositions, frame.positions)
      gl.uniform1fv(u.u_lightHeights, frame.heights)
      gl.uniform1fv(u.u_lightPowers, frame.powers)
      gl.uniform1f(u.u_ambient, lighting.ambient / 100)
      gl.uniform3f(u.u_ambientColor, ambientR, ambientG, ambientB)
      gl.uniform1f(u.u_exposure, LIGHTING_EXPOSURE)
      gl.uniform2f(u.u_worldSize, session.worldSize.x, session.worldSize.y)
    }

    // 1 — shadow-маска (RGBA-каналы по источникам), 2 — detail-текстура,
    // 3 — маска штампов (биндится на каждую отрисовку стороны с фишкой).
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.shadowMaskA!.texture)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, this.materialDetailTexture)
    gl.activeTexture(gl.TEXTURE0)

    gl.useProgram(this.surfaceFieldProgram)
    gl.uniform2f(this.surfaceFieldUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.surfaceFieldUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.surfaceFieldUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.surfaceFieldUniforms.u_camRot, camera.rotation)
    applyLights(this.surfaceFieldUniforms)
    gl.uniform1i(this.surfaceFieldUniforms.u_stampMask, 3)

    gl.useProgram(this.surfaceSolidProgram)
    gl.uniform2f(this.surfaceSolidUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.surfaceSolidUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.surfaceSolidUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.surfaceSolidUniforms.u_camRot, camera.rotation)
    applyLights(this.surfaceSolidUniforms)
  }

  private applyChipSurfaceStyle(
    cached: CachedTexture,
    material: number,
    bevelStrength: number,
    useStampMask: boolean,
  ): void {
    const { gl } = this
    const u = this.surfaceFieldUniforms
    gl.uniform1i(u.u_material, material)
    gl.uniform1i(u.u_bevelMode, 1)
    gl.uniform1f(u.u_bevelStrength, bevelStrength)
    gl.uniform1f(u.u_bevelWidth, 0)
    gl.uniform1f(u.u_bevelDarken, 0)
    gl.uniform1f(u.u_bevelSheen, 0)
    if (useStampMask && cached.stampMask) {
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, cached.stampMask)
      gl.uniform1i(u.u_stampMask, 3)
      gl.uniform1i(u.u_hasStampMask, 1)
      gl.activeTexture(gl.TEXTURE0)
    }
    else {
      gl.uniform1i(u.u_hasStampMask, 0)
    }
  }

  private drawStack(
    stack: PlacedStack,
    transform?: TabletopVisualTransform,
    drawLegacyShadow = true,
    lit = false,
  ) {
    if (stack.items.length === 0)
      return
    const topItem = stack.items[stack.items.length - 1]!

    const isFlipped = transform?.isFlipped ?? stack.isFlipped
    const activeSide = isFlipped && topItem.backConfig
      ? topItem.backConfig
      : topItem.config.front

    const cached = this.getOrBakeChipTextureFor(activeSide, stack.aspectW, stack.aspectH)
    if (!cached)
      return

    const { gl } = this
    const u = lit ? this.surfaceFieldUniforms : this.fieldUniforms
    const scale = transform?.scale ?? 1
    const w = stack.aspectW * stack.scale * scale * (transform?.scaleX ?? 1)
    const h = stack.aspectH * stack.scale * scale * (transform?.scaleY ?? 1)
    const x = transform?.x ?? stack.worldPos.x
    const y = transform?.y ?? stack.worldPos.y
    const rotation = transform?.rotation ?? stack.rotation

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(u.u_tex, 0)
    gl.uniform2f(u.u_rectSize, w, h)
    gl.uniform1f(u.u_rectRot, (rotation * Math.PI) / 180)
    gl.uniform2f(u.u_texSize, cached.width, cached.height)
    gl.uniform1i(u.u_patternType, 0)
    gl.uniform2f(u.u_tileScale, 1, 1)
    gl.uniform1f(u.u_opacity, 1)

    // 1. Старый объемный шлейф тени нужен только при выключенном освещении.
    if (drawLegacyShadow) {
      const maxShadow = Math.min(0.55, 0.06 + stack.items.length * 0.009)
      const steps = Math.min(8, Math.max(3, Math.ceil(stack.items.length / 4)))

      gl.uniform1i(u.u_tintMode, 1)
      gl.uniform1f(u.u_tintLod, 0)
      gl.uniform4fv(u.u_tintColor, [0.04, 0.06, 0.1, 0.09])

      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const offX = maxShadow * t
        const offY = maxShadow * t
        gl.uniform2f(
          u.u_rectPos,
          x + offX - w * 0.5,
          y + offY - h * 0.5,
        )
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }

    // 2. Тонкий темный кант самого среза стопки (имитация толщины пачки карт)
    const edgeOffset = Math.min(0.14, stack.items.length * 0.0025)
    if (edgeOffset > 0.01) {
      gl.uniform1i(u.u_tintMode, 1)
      gl.uniform1f(u.u_tintLod, 0)
      gl.uniform4fv(u.u_tintColor, [0.85, 0.85, 0.88, 0.95])
      if (lit)
        this.applyChipSurfaceStyle(cached, MATERIAL_PAPER, CARD_BEVEL_STRENGTH, false)
      gl.uniform2f(
        u.u_rectPos,
        x + edgeOffset - w * 0.5,
        y + edgeOffset - h * 0.5,
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    // 3. Сама верхняя карта/рубашка стопки поверх тени и среза
    gl.uniform1i(u.u_tintMode, 0)
    gl.uniform2f(
      u.u_rectPos,
      x - w * 0.5,
      y - h * 0.5,
    )
    if (lit) {
      const isCard = stack.entityType === 'card'
      this.applyChipSurfaceStyle(
        cached,
        isCard ? MATERIAL_GLOSSY_PAPER : MATERIAL_PLASTIC,
        isCard ? CARD_BEVEL_STRENGTH : CHIP_BEVEL_STRENGTH,
        true,
      )
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private drawChipTint(
    chip: PlacedChip,
    color: [number, number, number, number],
    offset = { x: 0, y: 0 },
  ) {
    const activeSide = chip.isFlipped && chip.backConfig
      ? chip.backConfig
      : chip.config.front
    const cached = this.getOrBakeChipTextureFor(activeSide, chip.config.aspectW, chip.config.aspectH)
    if (!cached)
      return

    const { gl } = this
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(this.fieldUniforms.u_tex, 0)

    const w = chip.config.aspectW * chip.config.scale
    const h = chip.config.aspectH * chip.config.scale

    gl.uniform2f(
      this.fieldUniforms.u_rectPos,
      chip.worldPos.x + offset.x - w * 0.5,
      chip.worldPos.y + offset.y - h * 0.5,
    )
    gl.uniform2f(this.fieldUniforms.u_rectSize, w, h)
    gl.uniform1f(this.fieldUniforms.u_rectRot, (chip.rotation * Math.PI) / 180)
    gl.uniform2f(this.fieldUniforms.u_texSize, cached.width, cached.height)
    gl.uniform1i(this.fieldUniforms.u_patternType, 0)
    gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)

    gl.uniform1i(this.fieldUniforms.u_tintMode, 1)
    gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
    gl.uniform4fv(this.fieldUniforms.u_tintColor, color)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // Сразу возвращаем режим обычной текстуры
    gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
  }

  private drawStackTint(
    stack: PlacedStack,
    color: [number, number, number, number],
    offset = { x: 0, y: 0 },
  ) {
    if (stack.items.length === 0)
      return
    const topItem = stack.items[stack.items.length - 1]!

    const activeSide = stack.isFlipped && topItem.backConfig
      ? topItem.backConfig
      : topItem.config.front

    const cached = this.getOrBakeChipTextureFor(activeSide, stack.aspectW, stack.aspectH)
    if (!cached)
      return

    const { gl } = this
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(this.fieldUniforms.u_tex, 0)

    const w = stack.aspectW * stack.scale
    const h = stack.aspectH * stack.scale

    gl.uniform2f(
      this.fieldUniforms.u_rectPos,
      stack.worldPos.x + offset.x - w * 0.5,
      stack.worldPos.y + offset.y - h * 0.5,
    )
    gl.uniform2f(this.fieldUniforms.u_rectSize, w, h)
    gl.uniform1f(this.fieldUniforms.u_rectRot, (stack.rotation * Math.PI) / 180)
    gl.uniform2f(this.fieldUniforms.u_texSize, cached.width, cached.height)
    gl.uniform1i(this.fieldUniforms.u_patternType, 0)
    gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)

    gl.uniform1i(this.fieldUniforms.u_tintMode, 1)
    gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
    gl.uniform4fv(this.fieldUniforms.u_tintColor, color)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
  }

  renderSelectionOverlay(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    selection: SelectionRenderState,
  ) {
    const { gl } = this
    gl.bindVertexArray(this.quadVao)

    // 1. Силуэтная подсветка выделенных стопок и фишек
    if (selection.selectedIds.size > 0) {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)

      const chipHighlight: [number, number, number, number] = [0.23, 0.43, 0.65, 0.4]

      for (const stack of session.stacks) {
        if (!selection.selectedIds.has(stack.instanceId) || stack.items.length === 0)
          continue
        const edgeOffset = Math.min(0.14, stack.items.length * 0.0025)
        this.drawStackTint(stack, chipHighlight, { x: 0, y: 0 })
        if (edgeOffset > 0.01) {
          this.drawStackTint(stack, chipHighlight, { x: edgeOffset, y: edgeOffset })
        }
      }

      for (const chip of session.chips) {
        if (!selection.selectedIds.has(chip.instanceId))
          continue
        this.drawChipTint(chip, chipHighlight)
      }
    }

    // 1b. Мягкая подсветка цели под курсором — показывает, на что подействует хоткей.
    if (selection.hoveredId && !selection.selectedIds.has(selection.hoveredId)) {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)

      const hoverHighlight: [number, number, number, number] = [0.95, 0.78, 0.35, 0.45]
      const hoveredStack = session.stacks.find(stack => stack.instanceId === selection.hoveredId)
      if (hoveredStack)
        this.drawStackTint(hoveredStack, hoverHighlight)
      const hoveredChip = session.chips.find(chip => chip.instanceId === selection.hoveredId)
      if (hoveredChip)
        this.drawChipTint(hoveredChip, hoverHighlight)
    }

    // 1c. Батл-трекер: текущий ход и чип под наведённым портретом.
    if (selection.battleTurnChipId || selection.battleHoverChipId) {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
      const turnChip = selection.battleTurnChipId
        ? session.chips.find(chip => chip.instanceId === selection.battleTurnChipId)
        : undefined
      if (turnChip)
        this.drawChipTint(turnChip, [0.95, 0.58, 0.2, 0.42])
      const battleHoveredChip = selection.battleHoverChipId
        ? session.chips.find(chip => chip.instanceId === selection.battleHoverChipId)
        : undefined
      if (battleHoveredChip && battleHoveredChip.instanceId !== selection.battleTurnChipId)
        this.drawChipTint(battleHoveredChip, [0.95, 0.78, 0.35, 0.38])
    }

    // 2. Подсветка выделенных полей (с их углом поворота!) и рамки выделения (угол = 0)
    gl.useProgram(this.solidProgram)
    gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
    gl.uniform1i(this.solidUniforms.u_shape, 0)

    if (selection.selectedIds.size > 0) {
      gl.uniform4fv(this.solidUniforms.u_color, [0.23, 0.43, 0.65, 0.25])
      for (const field of session.fields) {
        if (!selection.selectedIds.has(field.instanceId))
          continue
        gl.uniform2f(this.solidUniforms.u_rectPos, field.worldPos.x, field.worldPos.y)
        gl.uniform2f(this.solidUniforms.u_rectSize, field.size.x, field.size.y)
        gl.uniform1f(this.solidUniforms.u_rectRot, (field.rotation * Math.PI) / 180)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      for (const frame of session.frames) {
        if (!selection.selectedIds.has(frame.instanceId))
          continue
        gl.uniform2f(this.solidUniforms.u_rectPos, frame.worldPos.x, frame.worldPos.y)
        gl.uniform2f(this.solidUniforms.u_rectSize, frame.size.x, frame.size.y)
        gl.uniform1f(this.solidUniforms.u_rectRot, (frame.rotation * Math.PI) / 180)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }

    if (selection.hoveredId && !selection.selectedIds.has(selection.hoveredId)) {
      gl.uniform4fv(this.solidUniforms.u_color, [0.95, 0.78, 0.35, 0.22])
      const hoveredField = session.fields.find(field => field.instanceId === selection.hoveredId)
      if (hoveredField) {
        gl.uniform2f(this.solidUniforms.u_rectPos, hoveredField.worldPos.x, hoveredField.worldPos.y)
        gl.uniform2f(this.solidUniforms.u_rectSize, hoveredField.size.x, hoveredField.size.y)
        gl.uniform1f(this.solidUniforms.u_rectRot, (hoveredField.rotation * Math.PI) / 180)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      const hoveredFrame = session.frames.find(frame => frame.instanceId === selection.hoveredId)
      if (hoveredFrame) {
        gl.uniform2f(this.solidUniforms.u_rectPos, hoveredFrame.worldPos.x, hoveredFrame.worldPos.y)
        gl.uniform2f(this.solidUniforms.u_rectSize, hoveredFrame.size.x, hoveredFrame.size.y)
        gl.uniform1f(this.solidUniforms.u_rectRot, (hoveredFrame.rotation * Math.PI) / 180)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }

    if (selection.selectionBox) {
      const { start, end } = selection.selectionBox
      const x = Math.min(start.x, end.x)
      const y = Math.min(start.y, end.y)
      const w = Math.abs(end.x - start.x)
      const h = Math.abs(end.y - start.y)

      gl.uniform1f(this.solidUniforms.u_rectRot, 0) // Сбрасываем поворот для рамки!
      gl.uniform2f(this.solidUniforms.u_rectPos, x, y)
      gl.uniform2f(this.solidUniforms.u_rectSize, w, h)
      gl.uniform4fv(this.solidUniforms.u_color, [0.23, 0.43, 0.65, 0.2])
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  renderDrawingLassoOverlay(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    points: readonly { x: number, y: number }[],
    handles?: {
      frame: readonly { x: number, y: number }[] | null
      scaleHandles: readonly { x: number, y: number }[]
      rotateHandle: { x: number, y: number } | null
    },
  ) {
    if (points.length < 2)
      return
    const { gl } = this
    gl.useProgram(this.solidProgram)
    gl.bindVertexArray(this.quadVao)
    gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
    gl.uniform1i(this.solidUniforms.u_shape, 0)

    const toWorld = (point: { x: number, y: number }) => ({
      x: point.x * session.worldSize.x,
      y: point.y * session.worldSize.y,
    })
    const drawSegment = (a: { x: number, y: number }, b: { x: number, y: number }, thickness: number): void => {
      const x1 = a.x * session.worldSize.x
      const y1 = a.y * session.worldSize.y
      const x2 = b.x * session.worldSize.x
      const y2 = b.y * session.worldSize.y
      const dx = x2 - x1
      const dy = y2 - y1
      const length = Math.hypot(dx, dy)
      if (length < 1e-4)
        return
      const width = length + thickness
      gl.uniform2f(this.solidUniforms.u_rectPos, (x1 + x2) / 2 - width / 2, (y1 + y2) / 2 - thickness / 2)
      gl.uniform2f(this.solidUniforms.u_rectSize, width, thickness)
      gl.uniform1f(this.solidUniforms.u_rectRot, Math.atan2(dy, dx))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const zoom = Math.max(camera.zoom, 0.01)
    const thickness = Math.max(2 / zoom, 0.03)
    if (handles?.frame && handles.frame.length >= 2) {
      gl.uniform4fv(this.solidUniforms.u_color, [0.32, 0.68, 0.98, 0.35])
      for (let i = 0; i < handles.frame.length; i++)
        drawSegment(handles.frame[i]!, handles.frame[(i + 1) % handles.frame.length]!, Math.max(1 / zoom, 0.02))
    }

    gl.uniform4fv(this.solidUniforms.u_color, [0.32, 0.68, 0.98, 0.95])
    for (let i = 0; i < points.length; i++)
      drawSegment(points[i]!, points[(i + 1) % points.length]!, thickness)

    if (handles?.rotateHandle) {
      const frame = handles.frame
      if (frame && frame.length >= 2) {
        const topCenter = {
          x: (frame[0]!.x + frame[1]!.x) / 2,
          y: (frame[0]!.y + frame[1]!.y) / 2,
        }
        gl.uniform4fv(this.solidUniforms.u_color, [1, 0.72, 0.28, 0.75])
        drawSegment(topCenter, handles.rotateHandle, Math.max(1.5 / zoom, 0.03))
      }
    }

    const squareSize = 9 / zoom
    gl.uniform1f(this.solidUniforms.u_rectRot, 0)
    gl.uniform4fv(this.solidUniforms.u_color, [0.32, 0.68, 0.98, 1])
    for (const handle of handles?.scaleHandles ?? []) {
      const world = toWorld(handle)
      gl.uniform2f(this.solidUniforms.u_rectPos, world.x - squareSize / 2, world.y - squareSize / 2)
      gl.uniform2f(this.solidUniforms.u_rectSize, squareSize, squareSize)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    if (handles?.rotateHandle) {
      const world = toWorld(handles.rotateHandle)
      gl.uniform4fv(this.solidUniforms.u_color, [1, 0.72, 0.28, 1])
      gl.uniform2f(this.solidUniforms.u_rectPos, world.x - squareSize / 2, world.y - squareSize / 2)
      gl.uniform2f(this.solidUniforms.u_rectSize, squareSize, squareSize)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  private drawPlayerTokens(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    lit: boolean,
    localSlotId: string | null = null,
  ): void {
    if (!session.playerSlots.some(slot => slot.peerId && slot.worldPos))
      return
    const { gl } = this
    if (lit) {
      this.useSurfaceField(camera, cssWidth, cssHeight)
      gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
      gl.uniform1f(this.surfaceFieldUniforms.u_opacity, 1)
    }
    else {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
      gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
      gl.uniform1i(this.fieldUniforms.u_tintLod, 0)
    }

    for (const slot of session.playerSlots) {
      if (!slot.peerId || !slot.worldPos)
        continue
      this.drawPlayerToken(
        slot.avatarId || 'dog',
        slot.worldPos.x,
        slot.worldPos.y,
        slot.rotation ?? 0,
        lit,
      )
    }
    if (localSlotId) {
      const local = session.playerSlots.find(slot => slot.slotId === localSlotId)
      if (local?.peerId && local.worldPos)
        this.drawPlayerRing(local, camera, cssWidth, cssHeight)
    }
  }

  private getPlayerRingTexture(): CachedTexture {
    if (this.playerRingTexture)
      return this.playerRingTexture
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)'
    ctx.lineWidth = 18
    ctx.beginPath()
    ctx.arc(size * 0.5, size * 0.5, size * 0.43, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255, 255, 255, 1)'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.arc(size * 0.5, size * 0.5, size * 0.43, 0, Math.PI * 2)
    ctx.stroke()
    const { gl } = this
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.playerRingTexture = {
      texture,
      width: size,
      height: size,
      uid: this.nextTextureUid++,
    }
    return this.playerRingTexture
  }

  private drawPlayerRing(slot: PlayerSlot, camera: Camera2D, cssWidth: number, cssHeight: number): void {
    if (!slot.worldPos)
      return
    const cached = this.getPlayerRingTexture()
    const { gl } = this
    gl.useProgram(this.fieldProgram)
    gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(this.fieldUniforms.u_tex, 0)
    gl.uniform2f(
      this.fieldUniforms.u_rectPos,
      slot.worldPos.x - PLAYER_RING_SIZE * 0.5,
      slot.worldPos.y - PLAYER_RING_SIZE * 0.5,
    )
    gl.uniform2f(this.fieldUniforms.u_rectSize, PLAYER_RING_SIZE, PLAYER_RING_SIZE)
    gl.uniform1f(this.fieldUniforms.u_rectRot, 0)
    gl.uniform2f(this.fieldUniforms.u_texSize, cached.width, cached.height)
    gl.uniform1i(this.fieldUniforms.u_patternType, 0)
    gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)
    gl.uniform1i(this.fieldUniforms.u_tintMode, 1)
    gl.uniform4fv(this.fieldUniforms.u_tintColor, hexToRgba(slot.color, 0.95))
    gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
    gl.uniform1f(this.fieldUniforms.u_opacity, 1)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private drawPlayerToken(
    avatarId: string,
    centerX: number,
    centerY: number,
    rotation: number,
    lit: boolean,
  ): void {
    const cached = this.getOrRequestAvatarTexture(avatarId)
    if (!cached)
      return
    const { gl } = this
    const u = lit ? this.surfaceFieldUniforms : this.fieldUniforms
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(u.u_tex, 0)
    gl.uniform2f(u.u_rectPos, centerX - PLAYER_TOKEN_HALF_SIZE, centerY - PLAYER_TOKEN_HALF_SIZE)
    gl.uniform2f(u.u_rectSize, PLAYER_TOKEN_SIZE, PLAYER_TOKEN_SIZE)
    gl.uniform1f(u.u_rectRot, (rotation * Math.PI) / 180)
    gl.uniform2f(u.u_texSize, cached.width, cached.height)
    gl.uniform1i(u.u_patternType, 0)
    gl.uniform2f(u.u_tileScale, 1, 1)
    gl.uniform1i(u.u_tintMode, 0)
    gl.uniform1i(u.u_tintLod, 0)
    gl.uniform1f(u.u_opacity, 1)

    if (lit) {
      gl.uniform1i(this.surfaceFieldUniforms.u_material, MATERIAL_PLASTIC)
      gl.uniform1i(this.surfaceFieldUniforms.u_hasStampMask, 0)
      gl.uniform1i(this.surfaceFieldUniforms.u_bevelMode, 1)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelStrength, PLAYER_AVATAR_BEVEL_STRENGTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelWidth, 0.12)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelDarken, PLAYER_AVATAR_BEVEL_DARKEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelSheen, PLAYER_AVATAR_BEVEL_SHEEN)
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private drawField(field: PlacedField, transform?: TabletopVisualTransform, lit = false) {
    const cached = this.getOrRequestTexture(field.fieldAssetKey)
    if (!cached)
      return // Текстура еще грузится из IndexedDB

    const { gl } = this
    const u = lit ? this.surfaceFieldUniforms : this.fieldUniforms
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(u.u_tex, 0)

    const scale = transform?.scale ?? 1
    const x = transform?.x ?? field.worldPos.x
    const y = transform?.y ?? field.worldPos.y
    gl.uniform2f(u.u_rectPos, x, y)
    gl.uniform2f(
      u.u_rectSize,
      field.size.x * scale,
      field.size.y * scale * (transform?.scaleY ?? 1),
    )
    gl.uniform1f(
      u.u_rectRot,
      ((transform?.rotation ?? field.rotation) * Math.PI) / 180,
    )
    gl.uniform2f(u.u_texSize, cached.width, cached.height)
    gl.uniform1i(u.u_tintMode, 0)
    gl.uniform1f(u.u_opacity, 1)

    const mode = field.patternType === 'tile'
      ? 1
      : field.patternType === 'cover'
        ? 2
        : 0
    gl.uniform1i(u.u_patternType, mode)
    gl.uniform2f(
      u.u_tileScale,
      field.tileScale?.x ?? 4,
      field.tileScale?.y ?? 4,
    )

    if (lit) {
      gl.uniform1i(this.surfaceFieldUniforms.u_material, MATERIAL_FIELD)
      gl.uniform1i(this.surfaceFieldUniforms.u_hasStampMask, 0)
      gl.uniform1i(this.surfaceFieldUniforms.u_bevelMode, 2)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelStrength, FIELD_BEVEL_STRENGTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelWidth, FIELD_BEVEL_WIDTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelDarken, FIELD_BEVEL_DARKEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelSheen, FIELD_BEVEL_SHEEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_cornerRadius, SURFACE_CORNER_RADIUS * scale)
    }

    if (!lit) {
      gl.uniform1f(this.fieldUniforms.u_cornerRadius, SURFACE_CORNER_RADIUS * scale)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.uniform1f(this.fieldUniforms.u_cornerRadius, 0)
      return
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private renderDungeonLightLayer(session: TabletopSession, camera: Camera2D, cssWidth: number, cssHeight: number): void {
    if (!session.dungeons?.length)
      return
    const lights = session.chips
      .map(chip => ({
        chip,
        light: getChipLight(chip),
      }))
      .filter(entry => entry.light !== null && entry.light.intensity > 0)
    if (lights.length === 0)
      return
    const { gl } = this
    const scale = 12
    const width = Math.max(1, Math.ceil(session.worldSize.x * scale))
    const height = Math.max(1, Math.ceil(session.worldSize.y * scale))
    const key = `${session.id}:${session.revision}:${width}x${height}`
    if (key !== this.dungeonLightTextureKey || !this.dungeonLightTexture) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx)
        return
      ctx.clearRect(0, 0, width, height)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.globalCompositeOperation = 'lighter'
      for (const { chip, light } of lights) {
        const points = getChipLightVisibilityPolygon(session, chip)
        if (points.length < 3)
          continue
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(points[0]!.x, points[0]!.y)
        for (let i = 1; i < points.length; i++)
          ctx.lineTo(points[i]!.x, points[i]!.y)
        ctx.closePath()
        ctx.clip()
        const gradient = ctx.createRadialGradient(chip.worldPos.x, chip.worldPos.y, 0, chip.worldPos.x, chip.worldPos.y, light!.radius)
        const alpha = Math.max(0.05, light!.intensity / 100) * (light!.level === 'bright'
          ? 0.5
          : 0.3)
        gradient.addColorStop(0, hexToRgbaString(light!.color, alpha))
        gradient.addColorStop(0.5, hexToRgbaString(light!.color, alpha * 0.62))
        gradient.addColorStop(1, hexToRgbaString(light!.color, 0))
        ctx.fillStyle = gradient
        ctx.fillRect(chip.worldPos.x - light!.radius, chip.worldPos.y - light!.radius, light!.radius * 2, light!.radius * 2)
        ctx.restore()
      }
      const texture = this.dungeonLightTexture ?? gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      this.dungeonLightTexture = texture
      this.dungeonLightTextureKey = key
    }
    gl.useProgram(this.fieldProgram)
    gl.bindVertexArray(this.quadVao)
    gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
    gl.uniform2f(this.fieldUniforms.u_rectPos, 0, 0)
    gl.uniform2f(this.fieldUniforms.u_rectSize, session.worldSize.x, session.worldSize.y)
    gl.uniform1f(this.fieldUniforms.u_rectRot, 0)
    gl.uniform1i(this.fieldUniforms.u_patternType, 0)
    gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)
    gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
    gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
    gl.uniform1f(this.fieldUniforms.u_opacity, 1)
    gl.uniform1f(this.fieldUniforms.u_cornerRadius, 0)
    gl.uniform2f(this.fieldUniforms.u_texSize, width, height)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.dungeonLightTexture)
    gl.uniform1i(this.fieldUniforms.u_tex, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  private drawFrame(frame: TabletopFrame, transform: TabletopVisualTransform | undefined, camera: Camera2D, cssWidth: number, cssHeight: number, lit = false): void {
    const { gl } = this
    const scale = transform?.scale ?? 1
    const x = transform?.x ?? frame.worldPos.x
    const y = transform?.y ?? frame.worldPos.y
    const width = frame.size.x * scale * (transform?.scaleX ?? 1)
    const height = frame.size.y * scale * (transform?.scaleY ?? 1)
    const rotation = ((transform?.rotation ?? frame.rotation) * Math.PI) / 180

    if (lit) {
      gl.useProgram(this.surfaceSolidProgram)
      gl.uniform2f(this.surfaceSolidUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.surfaceSolidUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.surfaceSolidUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.surfaceSolidUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.surfaceSolidUniforms.u_rectPos, x, y)
      gl.uniform2f(this.surfaceSolidUniforms.u_rectSize, width, height)
      gl.uniform1f(this.surfaceSolidUniforms.u_rectRot, rotation)
      gl.uniform4fv(this.surfaceSolidUniforms.u_color, hexToRgba(frame.color))
      gl.uniform1i(this.surfaceSolidUniforms.u_material, MATERIAL_PAPER)
      gl.uniform1i(this.surfaceSolidUniforms.u_bevelMode, 2)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelStrength, FRAME_BEVEL_STRENGTH)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelWidth, FRAME_BEVEL_WIDTH)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelDarken, FRAME_BEVEL_DARKEN)
      gl.uniform1f(this.surfaceSolidUniforms.u_bevelSheen, FRAME_BEVEL_SHEEN)
      gl.uniform1f(this.surfaceSolidUniforms.u_cornerRadius, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    else {
      gl.useProgram(this.solidProgram)
      gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.solidUniforms.u_rectPos, x, y)
      gl.uniform2f(this.solidUniforms.u_rectSize, width, height)
      gl.uniform1f(this.solidUniforms.u_rectRot, rotation)
      gl.uniform1i(this.solidUniforms.u_shape, 0)
      gl.uniform4fv(this.solidUniforms.u_color, hexToRgba(frame.color))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const side = getFrameSide(frame, transform?.isFlipped ?? frame.isFlipped)
    if (side.contentType === 'empty' || !side.imageAssetKey)
      return
    const cached = this.getOrRequestTexture(side.imageAssetKey)
    if (!cached)
      return

    if (lit) {
      gl.useProgram(this.surfaceFieldProgram)
      gl.uniform2f(this.surfaceFieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.surfaceFieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.surfaceFieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.surfaceFieldUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.surfaceFieldUniforms.u_rectPos, x, y)
      gl.uniform2f(this.surfaceFieldUniforms.u_rectSize, width, height)
      gl.uniform1f(this.surfaceFieldUniforms.u_rectRot, rotation)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, cached.texture)
      gl.uniform1i(this.surfaceFieldUniforms.u_tex, 0)
      gl.uniform2f(this.surfaceFieldUniforms.u_texSize, cached.width, cached.height)
      gl.uniform1f(this.surfaceFieldUniforms.u_opacity, 1)
      gl.uniform1i(this.surfaceFieldUniforms.u_material, MATERIAL_PAPER)
      gl.uniform1i(this.surfaceFieldUniforms.u_hasStampMask, 0)
      gl.uniform1i(this.surfaceFieldUniforms.u_bevelMode, 2)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelStrength, FRAME_BEVEL_STRENGTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelWidth, FRAME_BEVEL_WIDTH)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelDarken, FRAME_BEVEL_DARKEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_bevelSheen, FRAME_BEVEL_SHEEN)
      gl.uniform1f(this.surfaceFieldUniforms.u_cornerRadius, 0)
      if (side.contentType === 'text') {
        gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 1)
        gl.uniform4fv(this.surfaceFieldUniforms.u_tintColor, hexToRgba(side.textStyle.color))
      }
      else {
        gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.uniform1i(this.surfaceFieldUniforms.u_tintMode, 0)
    }
    else {
      gl.useProgram(this.fieldProgram)
      gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
      gl.uniform2f(this.fieldUniforms.u_rectPos, x, y)
      gl.uniform2f(this.fieldUniforms.u_rectSize, width, height)
      gl.uniform1f(this.fieldUniforms.u_rectRot, rotation)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, cached.texture)
      gl.uniform1i(this.fieldUniforms.u_tex, 0)
      gl.uniform2f(this.fieldUniforms.u_texSize, cached.width, cached.height)
      gl.uniform1i(this.fieldUniforms.u_patternType, 0)
      gl.uniform2f(this.fieldUniforms.u_tileScale, 1, 1)
      gl.uniform1f(this.fieldUniforms.u_opacity, 1)
      gl.uniform1f(this.fieldUniforms.u_tintLod, 0)
      if (side.contentType === 'text') {
        gl.uniform1i(this.fieldUniforms.u_tintMode, 1)
        gl.uniform4fv(this.fieldUniforms.u_tintColor, hexToRgba(side.textStyle.color))
      }
      else {
        gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.uniform1i(this.fieldUniforms.u_tintMode, 0)
    }
  }

  renderRulerOverlay(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    path: GhostPathPreview,
  ) {
    if (path.cells.length === 0)
      return

    const { gl } = this
    gl.useProgram(this.solidProgram)
    gl.bindVertexArray(this.quadVao)
    gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
    gl.uniform1f(this.solidUniforms.u_rectRot, ((path.rotation ?? 0) * Math.PI) / 180)
    gl.uniform4fv(this.solidUniforms.u_color, [0.85, 0.48, 0.16, 0.35])

    const cellSize = session.grid.cellUnits
    const isHex = path.gridType === 'hex'
    gl.uniform1i(this.solidUniforms.u_shape, isHex ? 1 : 0)

    for (const cell of path.cells) {
      if (isHex) {
        const hexW = cellSize
        const hexH = cellSize * 1.1547005
        gl.uniform2f(this.solidUniforms.u_rectPos, cell.x - hexW * 0.5, cell.y - hexH * 0.5)
        gl.uniform2f(this.solidUniforms.u_rectSize, hexW, hexH)
      }
      else {
        gl.uniform2f(this.solidUniforms.u_rectPos, cell.x, cell.y)
        gl.uniform2f(this.solidUniforms.u_rectSize, cellSize, cellSize)
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    gl.uniform1i(this.solidUniforms.u_shape, 0)
  }

  renderGhostMoveOverlay(
    session: TabletopSession,
    camera: Camera2D,
    cssWidth: number,
    cssHeight: number,
    ghost: GhostRenderState,
  ) {
    const { gl } = this
    gl.bindVertexArray(this.quadVao)

    // 1. Подсветка клеток маршрута (строго без поворота: u_rectRot = 0)
    if (session.grid.enabled && ghost.path && ghost.path.cells.length > 0) {
      gl.useProgram(this.solidProgram)
      gl.uniform2f(this.solidUniforms.u_resolution, cssWidth, cssHeight)
      gl.uniform2f(this.solidUniforms.u_camPos, camera.x, camera.y)
      gl.uniform1f(this.solidUniforms.u_camZoom, camera.zoom)
      gl.uniform1f(this.solidUniforms.u_camRot, camera.rotation)
      gl.uniform1f(this.solidUniforms.u_rectRot, ((ghost.path.rotation ?? 0) * Math.PI) / 180)
      gl.uniform4fv(this.solidUniforms.u_color, [0.23, 0.43, 0.65, 0.28])

      const cellSize = session.grid.cellUnits
      const isHex = ghost.path.gridType === 'hex'
      gl.uniform1i(this.solidUniforms.u_shape, isHex ? 1 : 0)

      for (const cell of ghost.path.cells) {
        if (isHex) {
          const hexW = cellSize
          const hexH = cellSize * 1.1547005
          gl.uniform2f(this.solidUniforms.u_rectPos, cell.x - hexW * 0.5, cell.y - hexH * 0.5)
          gl.uniform2f(this.solidUniforms.u_rectSize, hexW, hexH)
        }
        else {
          gl.uniform2f(this.solidUniforms.u_rectPos, cell.x, cell.y)
          gl.uniform2f(this.solidUniforms.u_rectSize, cellSize, cellSize)
        }
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }

      gl.uniform1i(this.solidUniforms.u_shape, 0)
    }

    // 2. Отрисовка призраков полей, стопок и фишек с их поворотом
    gl.useProgram(this.fieldProgram)
    gl.uniform2f(this.fieldUniforms.u_resolution, cssWidth, cssHeight)
    gl.uniform2f(this.fieldUniforms.u_camPos, camera.x, camera.y)
    gl.uniform1f(this.fieldUniforms.u_camZoom, camera.zoom)
    gl.uniform1f(this.fieldUniforms.u_camRot, camera.rotation)
    gl.uniform1i(this.fieldUniforms.u_tintMode, 0)

    const ghostTint: [number, number, number, number] = [0.18, 0.52, 0.33, 0.35]
    const placements = new Map((ghost.placements ?? []).map(placement => [placement.id, placement]))

    for (const frame of session.frames) {
      if (!ghost.activeIds.has(frame.instanceId))
        continue
      this.drawFrame({
        ...frame,
        worldPos: {
          x: frame.worldPos.x + ghost.delta.x,
          y: frame.worldPos.y + ghost.delta.y,
        },
      }, undefined, camera, cssWidth, cssHeight)
    }

    for (const field of session.fields) {
      if (!ghost.activeIds.has(field.instanceId))
        continue
      const ghostField: PlacedField = {
        ...field,
        worldPos: {
          x: field.worldPos.x + ghost.delta.x,
          y: field.worldPos.y + ghost.delta.y,
        },
      }
      this.drawField(ghostField)
    }

    for (const stack of session.stacks) {
      if (!ghost.activeIds.has(stack.instanceId) || stack.items.length === 0)
        continue
      if (ghost.stackSpreadId === stack.instanceId) {
        for (const [index, item] of stack.items.entries()) {
          const placement = placements.get(stackSpreadPlacementId(stack.instanceId, index))
          if (!placement)
            continue
          const ghostChip: PlacedChip = {
            instanceId: stackSpreadPlacementId(stack.instanceId, index),
            packInstanceId: item.packInstanceId ?? stack.packInstanceId,
            name: item.name,
            entityType: item.entityType,
            kind: stack.kind,
            config: item.config,
            backConfig: item.backConfig,
            flippable: item.flippable,
            isFlipped: stack.isFlipped,
            worldPos: { x: placement.x, y: placement.y },
            rotation: placement.rotation,
            zIndex: index,
            gmOnly: item.gmOnly,
            canTakeToHand: item.canTakeToHand,
            recommendedHandSize: item.recommendedHandSize,
            teamId: item.teamId,
            label: item.label,
          }
          this.drawChip(ghostChip)
          this.drawChipTint(ghostChip, ghostTint)
        }
        continue
      }
      const placement = placements.get(stack.instanceId)
      const ghostStack: PlacedStack = {
        ...stack,
        worldPos: placement
          ? { x: placement.x, y: placement.y }
          : {
              x: stack.worldPos.x + ghost.delta.x,
              y: stack.worldPos.y + ghost.delta.y,
            },
        rotation: placement?.rotation ?? stack.rotation,
      }
      this.drawStack(ghostStack)
      this.drawStackTint(ghostStack, ghostTint)
    }

    for (const chip of session.chips) {
      if (!ghost.activeIds.has(chip.instanceId))
        continue
      const placement = placements.get(chip.instanceId)
      const ghostChip: PlacedChip = {
        ...chip,
        worldPos: placement
          ? { x: placement.x, y: placement.y }
          : {
              x: chip.worldPos.x + ghost.delta.x,
              y: chip.worldPos.y + ghost.delta.y,
            },
        rotation: placement?.rotation ?? chip.rotation,
      }
      this.drawChip(ghostChip)
      this.drawChipTint(ghostChip, ghostTint)
    }
  }

  private ensureDrawingTexture(layerId: string): { texture: WebGLTexture, width: number, height: number } | null {
    const existing = this.drawingTextures.get(layerId)
    if (existing)
      return existing
    const { gl } = this
    const texture = gl.createTexture()
    if (!texture)
      return null
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      DRAWING_SURFACE_WIDTH,
      DRAWING_SURFACE_HEIGHT,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    )
    const entry = { texture, width: DRAWING_SURFACE_WIDTH, height: DRAWING_SURFACE_HEIGHT }
    this.drawingTextures.set(layerId, entry)
    return entry
  }

  private finishDrawingUpload(layerId: string, deferMipmaps: boolean): void {
    const { gl } = this
    if (deferMipmaps) {
      // Пока идёт штрих, не пересобираем всю mip-цепочку на каждую точку пера.
      // На время частая отрисовка без мипмапов идёт по level 0 (LINEAR).
      if (!this.drawingMipmapStale.has(layerId)) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        this.drawingMipmapStale.add(layerId)
      }
      return
    }
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    this.drawingMipmapStale.delete(layerId)
  }

  /** Пересобрать mipmap, если после серии промежуточных обновлений он остался устаревшим. */
  refreshDrawingMipmaps(layerId: string): void {
    if (!this.drawingMipmapStale.has(layerId))
      return
    const entry = this.drawingTextures.get(layerId)
    if (!entry) {
      this.drawingMipmapStale.delete(layerId)
      return
    }
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, entry.texture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    this.drawingMipmapStale.delete(layerId)
  }

  setDrawingSurface(layerId: string, width: number, height: number, pixels: Uint8Array, deferMipmaps = false): void {
    if (width <= 0 || height <= 0 || pixels.length < width * height * 4)
      return
    const { gl } = this
    let entry = this.ensureDrawingTexture(layerId)
    if (!entry)
      return
    if (entry.width !== width || entry.height !== height) {
      gl.deleteTexture(entry.texture)
      this.drawingTextures.delete(layerId)
      this.drawingMipmapStale.delete(layerId)
      entry = this.ensureDrawingTexture(layerId)
      if (!entry)
        return
    }
    gl.bindTexture(gl.TEXTURE_2D, entry.texture)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    this.finishDrawingUpload(layerId, deferMipmaps)
  }

  updateDrawingRegion(layerId: string, x: number, y: number, width: number, height: number, pixels: Uint8Array, deferMipmaps = false): void {
    if (width <= 0 || height <= 0 || pixels.length < width * height * 4)
      return
    const entry = this.ensureDrawingTexture(layerId)
    if (!entry)
      return
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, entry.texture)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    this.finishDrawingUpload(layerId, deferMipmaps)
  }

  retainDrawingLayers(layerIds: ReadonlySet<string>): void {
    for (const [layerId, entry] of this.drawingTextures) {
      if (layerIds.has(layerId))
        continue
      this.gl.deleteTexture(entry.texture)
      this.drawingTextures.delete(layerId)
      this.drawingMipmapStale.delete(layerId)
    }
  }

  private getOrRequestTexture(assetKey: string): CachedTexture | null {
    const existing = this.textures.get(assetKey)
    if (existing)
      return existing

    if (!this.loadingKeys.has(assetKey)) {
      this.loadingKeys.add(assetKey)
      this.loadTextureFromMediaDb(assetKey).finally(() => {
        this.loadingKeys.delete(assetKey)
      })
    }
    return null
  }

  private getOrRequestAvatarTexture(avatarId: string): CachedTexture | null {
    const existing = this.avatarTextures.get(avatarId)
    if (existing)
      return existing

    if (!this.loadingAvatars.has(avatarId)) {
      this.loadingAvatars.add(avatarId)
      this.loadAvatarTexture(avatarId).catch((error) => {
        console.error('[Tabletop] Не удалось загрузить аватар игрока:', error)
      }).finally(() => {
        this.loadingAvatars.delete(avatarId)
      })
    }
    return null
  }

  private async loadAvatarTexture(avatarId: string) {
    let bitmap: ImageBitmap | null = null
    try {
      if (isDefaultAvatar(avatarId)) {
        const response = await fetch(getDefaultAvatarUrl(avatarId))
        if (response.ok)
          bitmap = await createImageBitmap(await response.blob())
      }
      else {
        const blob = await mediaDbService.getAssetBlob(avatarId)
        if (!blob) {
          this.onAssetMissing?.(avatarId)
          return
        }
        bitmap = await createImageBitmap(blob)
      }
    }
    catch (error) {
      console.error('[Tabletop] Ошибка загрузки аватара игрока:', error)
      return
    }
    if (!bitmap)
      return

    try {
      const size = PLAYER_AVATAR_TEXTURE_SIZE
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx)
        return
      ctx.save()
      ctx.beginPath()
      ctx.arc(size * 0.5, size * 0.5, size * 0.5, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
      const side = Math.min(bitmap.width, bitmap.height)
      const sx = (bitmap.width - side) * 0.5
      const sy = (bitmap.height - side) * 0.5
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
      ctx.restore()

      const { gl } = this
      const texture = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      this.avatarTextures.set(avatarId, {
        texture,
        width: size,
        height: size,
        uid: this.nextTextureUid++,
      })
      this.onContentReady?.()
    }
    finally {
      bitmap.close()
    }
  }

  private async loadTextureFromMediaDb(assetKey: string) {
    const blob = await mediaDbService.getAssetBlob(assetKey)
    if (!blob) {
      this.onAssetMissing?.(assetKey)
      return
    }
    if (!this.gl)
      return

    const bitmap = await createImageBitmap(blob)
    const { gl } = this

    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.textures.set(assetKey, {
      texture,
      width: bitmap.width,
      height: bitmap.height,
      uid: this.nextTextureUid++,
    })
    this.onContentReady?.()
    bitmap.close()
  }

  destroy() {
    this.disposed = true
    this.sortedSceneCache = null
    this.chipBakeQueue.length = 0
    this.bakingKeys.clear()
    for (const item of this.textures.values()) {
      this.gl.deleteTexture(item.texture)
    }
    this.textures.clear()
    for (const item of this.avatarTextures.values())
      this.gl.deleteTexture(item.texture)
    this.avatarTextures.clear()
    this.gl.deleteProgram(this.solidProgram)
    this.gl.deleteProgram(this.fieldProgram)
    this.gl.deleteProgram(this.gridProgram)
    this.gl.deleteProgram(this.surfaceFieldProgram)
    this.gl.deleteProgram(this.surfaceSolidProgram)
    this.gl.deleteProgram(this.shadowSampleProgram)
    this.gl.deleteProgram(this.backgroundProgram)
    this.gl.deleteProgram(this.contactShadowProgram)
    for (const item of this.bakedChips.values()) {
      this.gl.deleteTexture(item.texture)
      if (item.stampMask)
        this.gl.deleteTexture(item.stampMask)
    }
    this.bakedChips.clear()
    if (this.materialDetailTexture)
      this.gl.deleteTexture(this.materialDetailTexture)
    this.materialDetailTexture = null
    if (this.stagingBoxTexture)
      this.gl.deleteTexture(this.stagingBoxTexture.texture)
    if (this.playerRingTexture)
      this.gl.deleteTexture(this.playerRingTexture.texture)
    this.playerRingTexture = null
    this.stagingBoxTexture = null
    this.stagingBoxKey = null
    for (const entry of this.drawingTextures.values())
      this.gl.deleteTexture(entry.texture)
    this.drawingTextures.clear()
    this.drawingMipmapStale.clear()
    this.disposeShadowTarget(this.shadowMaskA)
    this.disposeShadowTarget(this.shadowMaskLocal)
    this.shadowMaskA = null
    this.shadowMaskLocal = null
    this.shadowLocalActive = false
    this.shadowMaskSignature = null
    this.gl.deleteVertexArray(this.quadVao)
    this.gl.deleteVertexArray(this.contactShadowVao)
    this.gl.deleteBuffer(this.contactShadowBuffer)
    if (this.quadBuffer)
      this.gl.deleteBuffer(this.quadBuffer)
  }

  private createQuadVao(): WebGLVertexArrayObject {
    const { gl } = this
    const vao = gl.createVertexArray()!
    const vbo = gl.createBuffer()!
    this.quadBuffer = vbo
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return vao
  }

  private createContactShadowVao(): WebGLVertexArrayObject {
    const { gl } = this
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const stride = 9 * 4
    gl.bindBuffer(gl.ARRAY_BUFFER, this.contactShadowBuffer)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 0)
    gl.vertexAttribDivisor(1, 1)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 8)
    gl.vertexAttribDivisor(2, 1)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 16)
    gl.vertexAttribDivisor(3, 1)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 32)
    gl.vertexAttribDivisor(4, 1)
    gl.bindVertexArray(null)
    return vao
  }

  private createContactShadowUniforms(): ContactShadowUniforms {
    const { gl } = this
    const program = this.contactShadowProgram
    const loc = (name: string) => gl.getUniformLocation(program, name)
    return {
      u_resolution: loc('u_resolution'),
      u_camPos: loc('u_camPos'),
      u_camZoom: loc('u_camZoom'),
      u_camRot: loc('u_camRot'),
    }
  }

  private createProgram(vsSource: string, fsSource: string): WebGLProgram {
    const { gl } = this
    const vs = this.compileShader(gl.VERTEX_SHADER, vsSource)
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSource)
    const prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || t('tabletop.shader_linking_error'))
    }
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return prog
  }

  private compileShader(type: number, source: string): WebGLShader {
    const { gl } = this
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || t('tabletop.shader_compilation_error'))
    }
    return shader
  }

  private drawChip(chip: PlacedChip, transform?: TabletopVisualTransform, lit = false) {
    const activeSide: ChipSideConfig
      = (transform?.isFlipped ?? chip.isFlipped) && chip.backConfig
        ? chip.backConfig
        : chip.config.front

    const cached = this.getOrBakeChipTextureFor(
      activeSide,
      chip.config.aspectW,
      chip.config.aspectH,
    )
    if (!cached)
      return

    const { gl } = this
    const u = lit ? this.surfaceFieldUniforms : this.fieldUniforms
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cached.texture)
    gl.uniform1i(u.u_tex, 0)

    const scale = transform?.scale ?? 1
    const width = Math.max(
      0.001,
      chip.config.aspectW * chip.config.scale * scale * (transform?.scaleX ?? 1),
    )
    const height = Math.max(
      0.001,
      chip.config.aspectH * chip.config.scale * scale * (transform?.scaleY ?? 1),
    )
    const x = transform?.x ?? chip.worldPos.x
    const y = transform?.y ?? chip.worldPos.y
    const rotation = transform?.rotation ?? chip.rotation

    // worldPos фишки — это её центр, поэтому для шейдера сдвигаем на половину размера
    gl.uniform2f(u.u_rectPos, x - width * 0.5, y - height * 0.5)
    gl.uniform2f(u.u_rectSize, width, height)
    gl.uniform1f(u.u_rectRot, (rotation * Math.PI) / 180)
    gl.uniform2f(u.u_texSize, cached.width, cached.height)
    gl.uniform1i(u.u_patternType, 0) // stretch
    gl.uniform2f(u.u_tileScale, 1, 1)
    gl.uniform1i(u.u_tintMode, 0)
    gl.uniform1f(u.u_opacity, 1)

    if (lit) {
      const isCard = chip.entityType === 'card'
      this.applyChipSurfaceStyle(
        cached,
        isCard ? MATERIAL_GLOSSY_PAPER : MATERIAL_PLASTIC,
        isCard ? CARD_BEVEL_STRENGTH : CHIP_BEVEL_STRENGTH,
        true,
      )
    }

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private getOrBakeChipTextureFor(
    side: ChipSideConfig,
    aspectW: number,
    aspectH: number,
  ): CachedTexture | null {
    const aspectKey = `${aspectW}:${aspectH}`
    let entries = this.chipSvgCache.get(side)
    if (!entries) {
      entries = new Map()
      this.chipSvgCache.set(side, entries)
    }
    let entry = entries.get(aspectKey)
    if (!entry) {
      const svg = buildChipSideSvg(side, aspectW, aspectH, false)
      entry = {
        bakeKey: this.hashString(svg),
        svg,
        maskSvg: side.stamps.length > 0
          ? buildChipStampMaskSvg(side, aspectW, aspectH)
          : null,
      }
      entries.set(aspectKey, entry)
    }
    return this.getOrBakeChipTexture(entry.bakeKey, entry.svg, entry.maskSvg)
  }

  private getOrBakeChipTexture(bakeKey: string, svg: string, maskSvg: string | null = null): CachedTexture | null {
    if (this.disposed || this.failedBakeKeys.has(bakeKey))
      return null
    const existing = this.bakedChips.get(bakeKey)
    if (existing)
      return existing

    if (!this.bakingKeys.has(bakeKey)) {
      this.bakingKeys.add(bakeKey)
      this.chipBakeQueue.push({ bakeKey, svg, maskSvg })
      this.scheduleChipBakePump()
    }
    return null
  }

  private scheduleChipBakePump(): void {
    if (this.disposed || this.chipBakePumpScheduled || this.chipBakeQueue.length === 0)
      return
    this.chipBakePumpScheduled = true
    const run = () => {
      this.chipBakePumpScheduled = false
      if (this.disposed)
        return
      const startedAt = performance.now()
      while (
        this.activeChipBakes < CHIP_BAKE_CONCURRENCY
        && this.chipBakeQueue.length > 0
        && performance.now() - startedAt < CHIP_BAKE_FRAME_BUDGET_MS
      ) {
        const task = this.chipBakeQueue.shift()!
        this.activeChipBakes += 1
        void this.bakeChipTexture(task).finally(() => {
          this.activeChipBakes -= 1
          this.scheduleChipBakePump()
        })
      }
      if (this.chipBakeQueue.length > 0)
        this.scheduleChipBakePump()
    }
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(run)
    else
      setTimeout(run, 0)
  }

  private async bakeChipTexture(task: { bakeKey: string, svg: string, maskSvg: string | null }): Promise<void> {
    const { bakeKey, svg, maskSvg } = task
    try {
      const [bitmap, mask] = await Promise.all([
        bakeSvgToBitmap(svg, 2),
        maskSvg
          ? bakeSvgToAlphaMask(maskSvg, 1).catch(() => null)
          : Promise.resolve(null),
      ])
      if (this.disposed || !this.gl) {
        bitmap.close()
        return
      }
      const { gl } = this
      gl.activeTexture(gl.TEXTURE0)
      const texture = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

      let stampMask: WebGLTexture | null = null
      if (mask) {
        stampMask = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, stampMask)
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.R8,
          mask.width,
          mask.height,
          0,
          gl.RED,
          gl.UNSIGNED_BYTE,
          mask.pixels,
        )
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      }

      this.bakedChips.set(bakeKey, {
        texture,
        width: bitmap.width,
        height: bitmap.height,
        uid: this.nextTextureUid++,
        stampMask,
      })
      this.onContentReady?.()
      bitmap.close()
    }
    catch (err) {
      console.error('Ошибка запекания SVG фишки:', err, svg)
      this.failedBakeKeys.add(bakeKey)
    }
    finally {
      this.bakingKeys.delete(bakeKey)
    }
  }

  private hashString(str: string): string {
    let hash = 2166136261
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    return (hash >>> 0).toString(36)
  }
}
