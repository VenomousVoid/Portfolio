export const heightBlurFragmentShader = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSource;
uniform vec2 texelSize;
uniform vec2 uDirection; // (1, 0) for horizontal pass, (0, 1) for vertical pass
uniform float uRadius;

void main() {
  vec2 stepUv = texelSize * uDirection * uRadius;

  float sum = 0.0;
  sum += texture2D(uSource, vUv - stepUv * 4.0).x * 0.051;
  sum += texture2D(uSource, vUv - stepUv * 3.0).x * 0.091;
  sum += texture2D(uSource, vUv - stepUv * 2.0).x * 0.122;
  sum += texture2D(uSource, vUv - stepUv * 1.0).x * 0.153;
  sum += texture2D(uSource, vUv).x                 * 0.166;
  sum += texture2D(uSource, vUv + stepUv * 1.0).x * 0.153;
  sum += texture2D(uSource, vUv + stepUv * 2.0).x * 0.122;
  sum += texture2D(uSource, vUv + stepUv * 3.0).x * 0.091;
  sum += texture2D(uSource, vUv + stepUv * 4.0).x * 0.051;

  gl_FragColor = vec4(sum, 0.0, 0.0, 1.0);
}
`;
