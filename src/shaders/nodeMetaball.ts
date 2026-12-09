export const nodeMetaballVertexShader = /* glsl */ `
precision highp float;

attribute vec2 aCenter;
attribute float aRadius;

uniform vec2 uViewport;

varying vec2 vLocal;

void main() {
  vLocal = position.xy;

  // Quad spans 2.35x visual radius so Wyvill kernel tapers smoothly to 0 before edge
  vec2 worldPos = aCenter + position.xy * (aRadius * 2.35);
  vec2 ndc = vec2(
    (worldPos.x / max(uViewport.x, 1.0)) * 2.0 - 1.0,
    1.0 - (worldPos.y / max(uViewport.y, 1.0)) * 2.0
  );

  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const nodeMetaballFragmentShader = /* glsl */ `
precision highp float;

varying vec2 vLocal;

void main() {
  float d2 = dot(vLocal, vLocal);
  if (d2 >= 1.0) discard;

  float q = 1.0 - d2;
  float w = q * q * q * 1.08;

  gl_FragColor = vec4(w, w, w, 1.0);
}
`;
