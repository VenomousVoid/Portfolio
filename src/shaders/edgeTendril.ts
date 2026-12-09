export const edgeTendrilVertexShader = /* glsl */ `
precision highp float;

attribute vec2 aStart;
attribute vec2 aEnd;
attribute vec4 aParams; // x = endHalfW, y = midHalfW, z = intensity, w = isRetracting (0 or 1)

uniform vec2 uViewport;

varying float vAcross;
varying float vAlong;
varying float vIntensity;
varying float vRetracting;

void main() {
  float t = position.x + 0.5; // 0 at start, 1 at end
  vAlong = t;
  vAcross = position.y; // -1 .. +1
  vIntensity = aParams.z;
  vRetracting = aParams.w;

  vec2 seg = aEnd - aStart;
  float len = length(seg);
  vec2 dir = len > 0.001 ? seg / len : vec2(1.0, 0.0);
  vec2 perp = vec2(-dir.y, dir.x);

  // Symmetric pinch toward middle for viscous liquid neck
  float centerPinch = 1.0 - pow(abs(t * 2.0 - 1.0), 1.6);
  float halfW = mix(aParams.x, aParams.y, centerPinch);

  // If retracting broken half, taper down smoothly toward broken tip (t -> 1)
  if (aParams.w > 0.5) {
    halfW = mix(aParams.x, aParams.y * 0.45, smoothstep(0.15, 1.0, t));
  }

  float quadHalfW = max(halfW * 2.35, 1.5);
  vec2 worldPos = mix(aStart, aEnd, t) + perp * (position.y * quadHalfW);

  vec2 ndc = vec2(
    (worldPos.x / max(uViewport.x, 1.0)) * 2.0 - 1.0,
    1.0 - (worldPos.y / max(uViewport.y, 1.0)) * 2.0
  );

  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const edgeTendrilFragmentShader = /* glsl */ `
precision highp float;

varying float vAcross;
varying float vAlong;
varying float vIntensity;
varying float vRetracting;

void main() {
  float r2 = vAcross * vAcross;
  if (r2 >= 1.0) discard;

  float q = 1.0 - r2;
  float crossW = q * q * q;

  // Fade gently inside host node center so nodes don't bloat, plus clean tip taper when broken
  float startFade = smoothstep(0.0, 0.16, vAlong);
  float endFade = vRetracting > 0.5
    ? smoothstep(1.0, 0.62, vAlong)
    : smoothstep(1.0, 0.84, vAlong);

  float w = crossW * startFade * endFade * vIntensity;
  gl_FragColor = vec4(w, w, w, 1.0);
}
`;
