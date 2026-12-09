export const displayFragmentShader = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform sampler2D uDensity;
uniform sampler2D uHeight;
uniform vec2 heightTexelSize;
uniform float uAspectRatio;
uniform float uTime;
uniform float uThreshold;
uniform float uEdgeSoftness;
uniform float uSpecularIntensity;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  // Sample smoothly blurred dome height field
  vec2 hStep = heightTexelSize * 1.45;
  float hL = texture2D(uHeight, vUv - vec2(hStep.x, 0.0)).x;
  float hR = texture2D(uHeight, vUv + vec2(hStep.x, 0.0)).x;
  float hB = texture2D(uHeight, vUv - vec2(0.0, hStep.y)).x;
  float hT = texture2D(uHeight, vUv + vec2(0.0, hStep.y)).x;
  float hC = texture2D(uHeight, vUv).x;

  // Subtle low-frequency organic wobble on threshold iso-level
  vec2 noiseCoord = vUv * vec2(uAspectRatio, 1.0) * 10.5 + vec2(uTime * 0.14, -uTime * 0.10);
  float wobbleWeight = smoothstep(0.25, 0.72, hC);
  float wobble = (valueNoise(noiseCoord) - 0.5) * 0.022 * wobbleWeight;

  float rawDensity = texture2D(uDensity, vUv).x;
  float iso = uThreshold + wobble;
  float edgeW = max(uEdgeSoftness, 0.003);
  float liquidMask = smoothstep(iso - edgeW, iso + edgeW, rawDensity);

  // Flat charcoal background (#0b0b0c) strictly outside liquid
  vec3 bgColor = vec3(0.0431, 0.0431, 0.0471);

  if (liquidMask <= 0.001) {
    gl_FragColor = vec4(bgColor, 1.0);
    return;
  }

  // Plump rounded liquid dome profile for droplets and connecting tendrils
  float domeL = pow(clamp(hL * 0.76, 0.0, 1.0), 0.54);
  float domeR = pow(clamp(hR * 0.76, 0.0, 1.0), 0.54);
  float domeB = pow(clamp(hB * 0.76, 0.0, 1.0), 0.54);
  float domeT = pow(clamp(hT * 0.76, 0.0, 1.0), 0.54);
  float domeC = pow(clamp(hC * 0.76, 0.0, 1.0), 0.54);

  float dhdx = (domeR - domeL) * 0.5;
  float dhdy = (domeT - domeB) * 0.5;

  float normalStrength = 13.5;
  vec3 N = normalize(vec3(-dhdx * normalStrength, -dhdy * normalStrength, 1.0));

  vec2 centered = (vUv - 0.5) * vec2(uAspectRatio, 1.0);
  vec3 V = normalize(vec3(-centered * 0.30, 1.0));

  // Near-black obsidian liquid body with subtle dark-grey interior thickness gradient
  vec3 outerBlack = vec3(0.011, 0.012, 0.015);
  vec3 innerDarkGrey = vec3(0.052, 0.056, 0.066);
  float interiorFactor = smoothstep(0.32, 0.92, domeC);
  vec3 bodyColor = mix(outerBlack, innerDarkGrey, interiorFactor * 0.80);

  // Studio softbox key & rim light rig
  vec3 L1 = normalize(vec3(-0.46, 0.68, 0.78));
  vec3 L2 = normalize(vec3(0.76, -0.46, 0.46));
  vec3 L3 = normalize(vec3(0.14, 0.92, 0.38));

  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  vec3 H3 = normalize(L3 + V);

  float NdotH1 = max(dot(N, H1), 0.0);
  float NdotH2 = max(dot(N, H2), 0.0);
  float NdotH3 = max(dot(N, H3), 0.0);

  // Sharp cool-white specular highlights + crisp softbox catchlight
  float softboxCatch = smoothstep(0.955, 0.985, NdotH1) * 0.44;
  float broadGloss = pow(NdotH1, 36.0) * 0.12 + pow(NdotH2, 28.0) * 0.08;
  float sharpSpec = pow(NdotH1, 240.0) * 0.74 + pow(NdotH3, 190.0) * 0.34 + pow(NdotH2, 160.0) * 0.22 + softboxCatch;

  vec3 coolWhite = vec3(0.90, 0.93, 0.98);
  vec3 coolGrey = vec3(0.54, 0.58, 0.65);

  // Thin grazing Fresnel rim
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - NdotV, 3.0);
  vec3 fresnelRim = vec3(0.44, 0.48, 0.56) * fresnel * 0.78;

  // Very restrained #7CFF3A glint strictly on a few grazing highlight edges
  vec3 acidGreen = vec3(0.486, 1.0, 0.227);
  vec3 L_acid = normalize(vec3(-0.82, 0.54, 0.20));
  float acidRimAlign = pow(max(dot(N, L_acid), 0.0), 4.0);
  float acidMask = smoothstep(0.11, 0.42, fresnel * acidRimAlign) * smoothstep(0.06, 0.36, domeC);

  vec3 lighting =
    (coolGrey * broadGloss + coolWhite * sharpSpec) * uSpecularIntensity +
    fresnelRim * (0.60 + 0.40 * uSpecularIntensity) +
    acidGreen * acidMask * 0.42 * uSpecularIntensity;

  float contactDarken = mix(0.78, 1.0, smoothstep(0.0, 0.42, liquidMask));
  vec3 liquidColor = (bodyColor + lighting) * contactDarken;

  vec3 finalColor = mix(bgColor, liquidColor, liquidMask);
  gl_FragColor = vec4(finalColor, 1.0);
}
`;
