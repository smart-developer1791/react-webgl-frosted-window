export const vertexShader = `#version 300 es
  out vec2 uv;

  void main() {
    vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    uv = vec2(corner.x, 1.0 - corner.y);
    gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const fragmentShader = `#version 300 es
  precision highp float;

  in vec2 uv;
  out vec4 result;
  uniform sampler2D panorama;
  uniform sampler2D crystals;
  uniform sampler2D thaw;
  uniform sampler2D greeting;
  uniform vec2 crop;
  uniform vec2 cropOffset;
  uniform float aspect;
  uniform float frost;
  uniform float time;
  uniform float clearGlass;

  float hash(vec2 point) {
    vec3 p = fract(vec3(point.xyx) * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float cloud(vec2 point) {
    vec2 cell = floor(point);
    vec2 fraction = fract(point);
    vec2 ease = fraction * fraction * (3.0 - 2.0 * fraction);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), ease.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), ease.x),
      ease.y
    );
  }

  vec3 viewAt(vec2 point) {
    return texture(panorama, point * crop + cropOffset).rgb;
  }

  vec3 scatterAt(vec2 point, float blur) {
    return textureLod(panorama, point * crop + cropOffset, blur).rgb;
  }

  float snowAt(vec2 point, float scale, float velocity, float seed) {
    vec2 grid = point * scale + vec2(-time * velocity * 0.22, -time * velocity) + seed;
    vec2 cell = floor(grid);
    float chance = hash(cell);
    vec2 center = vec2(0.26 + 0.48 * hash(cell + 27.0), 0.22 + 0.56 * hash(cell - 19.0));
    vec2 local = fract(grid) - center;
    return (1.0 - smoothstep(0.011, 0.050 + 0.047 * chance, length(local))) * step(0.73, chance);
  }

  void main() {
    vec2 physical = uv * vec2(aspect, 1.0);
    vec2 physicalScale = vec2(1.0 / aspect, 1.0);
    vec2 glass = texture(thaw, uv).rg;
    float crystal = texture(crystals, uv).r;
    float distanceToFrame = min(min(physical.x, aspect - physical.x), min(uv.y, 1.0 - uv.y));
    float banks = cloud(physical * 7.4 + 6.3);
    float clumps = cloud(physical * 23.0 + 3.7);
    vec2 rotated = mat2(0.82, -0.57, 0.57, 0.82) * physical;
    float grains = cloud(rotated * vec2(245.0, 182.0));
    float grit = hash(floor(physical * 870.0));
    float rim = exp(-distanceToFrame * (8.4 + 5.0 * clumps));
    float banksOfIce = smoothstep(0.34, 0.81, banks * 0.61 + clumps * 0.23 + grains * 0.16 + rim * 0.56);
    float frostDepth = frost * (0.30 + 0.65 * banksOfIce + 0.49 * rim + 0.32 * crystal);
    float edgeVariation = (grains - 0.5) * 0.26 + (clumps - 0.5) * 0.10;
    float temperature = max(clearGlass, glass.r + (1.0 - glass.r) * edgeVariation * smoothstep(0.0, 0.24, glass.r));
    float clearance = smoothstep(0.12, 0.89, temperature);
    float coolingEdge = smoothstep(0.16, 0.43, temperature) * (1.0 - smoothstep(0.60, 0.93, temperature));
    float damp = glass.g * (1.0 - clearGlass);
    float opaque = min(frostDepth, 1.0) * (1.0 - clearance);

    float droplets = 0.0;
    vec2 distortion = vec2(0.0);
    if (damp > 0.02) {
      vec2 grid = physical * 123.0;
      vec2 cell = floor(grid);
      float habit = hash(cell + 14.0);
      vec2 bead = fract(grid) - vec2(0.27 + habit * 0.45, 0.29 + 0.42 * hash(cell - 1.0));
      float beadEdge = length(bead * vec2(1.0, 0.83));
      droplets = damp * step(0.65, habit) * (1.0 - smoothstep(0.055, 0.18, beadEdge));
      distortion = (bead * droplets * 0.022 + (clumps - 0.5) * coolingEdge * 0.005) * physicalScale;
    }

    vec3 outside = viewAt(uv + distortion);
    float flakes = 0.60 * snowAt(physical, 20.0, 0.67, 5.2) + 0.33 * snowAt(physical, 41.0, 0.56, 11.8);
    outside = mix(outside, vec3(0.87, 0.93, 1.0), flakes * 0.60);
    // A gentle shadow on the glass keeps the etched greeting readable over the snow.
    float printShadow = 1.0 - smoothstep(0.02, 0.72, uv.x);
    outside *= 0.94 - printShadow * 0.31;

    vec4 letters = texture(greeting, uv + distortion * 0.6);
    vec3 clearView = mix(outside, letters.rgb, letters.a);
    vec3 color = clearView;

    if (opaque > 0.007) {
      vec2 smear = (0.005 + 0.030 * opaque) * physicalScale;
      float blur = 0.7 + 4.8 * opaque;
      vec3 blurred = scatterAt(uv, blur) * 0.46;
      blurred += scatterAt(uv + smear * vec2(0.82, 0.42), blur - 0.35) * 0.28;
      blurred += scatterAt(uv + smear * vec2(-0.78, -0.83), blur - 0.35) * 0.26;
      blurred *= 0.87 - printShadow * 0.21;
      float milky = clamp(0.26 + 0.31 * banksOfIce + 0.24 * rim + 0.13 * grains, 0.0, 0.94);
      vec3 iceColor = mix(vec3(0.35, 0.48, 0.59), vec3(0.64, 0.74, 0.82), banksOfIce * 0.76 + rim * 0.24);
      vec3 glaze = mix(blurred * vec3(0.86, 0.95, 1.07), iceColor, milky);
      float outline = texture(greeting, uv + 0.15 * smear).a;
      glaze = mix(glaze, mix(vec3(0.48, 0.53, 0.58), vec3(0.90, 0.82, 0.68), 1.0 - rim), outline * 0.78);
      color = mix(clearView, glaze, min(1.0, opaque * 1.20));
    }

    float needleLight = pow(crystal, 0.96) * frost * (1.0 - clearance);
    float powder = (grit - 0.50) * opaque * 0.085;
    float facets = (smoothstep(0.67, 0.97, grains) - 0.25) * opaque * (0.08 + 0.08 * rim);
    color += vec3(0.58, 0.73, 0.88) * (needleLight * (0.25 + 0.33 * rim) + powder + facets);
    color *= 1.0 - coolingEdge * damp * 0.09;
    color += vec3(0.70, 0.84, 0.94) * (droplets * 0.27 + coolingEdge * damp * (0.017 + grains * 0.044));

    float reflectedLight = (uv.x + uv.y * 0.34 - 1.07) * 7.2;
    float reflection = exp(-reflectedLight * reflectedLight) * 0.048;
    color += vec3(0.40, 0.55, 0.68) * reflection * (0.45 + frostDepth);
    color *= 1.0 - exp(-distanceToFrame * 71.0) * 0.29;
    result = vec4(color, 1.0);
  }
`
