import * as THREE from 'three';
import {
  DEFAULT_FLUID_CONFIG,
  type FluidConfig,
} from './config';
import {
  GraphPhysics,
  type AvoidRect,
  type GraphPhysicsConfig,
  type PointerState,
} from './GraphPhysics';
import { baseVertexShader } from '../shaders/baseVertex';
import {
  nodeMetaballVertexShader,
  nodeMetaballFragmentShader,
} from '../shaders/nodeMetaball';
import {
  edgeTendrilVertexShader,
  edgeTendrilFragmentShader,
} from '../shaders/edgeTendril';
import { heightBlurFragmentShader } from '../shaders/heightBlur';
import { displayFragmentShader } from '../shaders/display';

export { DEFAULT_FLUID_CONFIG, type FluidConfig };

const MAX_NODES = 256;
const MAX_EDGE_INSTANCES = 1024;
const QUALITY_WINDOW_MS = 2000;
const TARGET_FPS_FLOOR = 45;
const FRAME_TIME_THRESHOLD_MS = 1000 / TARGET_FPS_FLOOR;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches)
  );
}

export class FluidSimulation {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private config: FluidConfig;
  private physics: GraphPhysics;

  private width = 1;
  private height = 1;
  private dpr = 1;

  private isFallbackMode = false;
  private isSoftwareGl = false;
  private isTouchDevice = false;
  private isDisposed = false;
  private isPaused = false;
  private isContextLost = false;

  // Adaptive quality state (monotonic step-down only, never steps back up)
  private densityResolutionScale = 0.5;
  private qualityStep = 0;
  private clusterReduction = 0;
  private frameTimeSamples: Array<{ time: number; ms: number }> = [];
  private qualityWindowStart = 0;

  private frameId = 0;
  private isTimeoutFrame = false;
  private lastTimestamp = 0;
  private simTime = 0;

  private pointer: PointerState = {
    x: 0,
    y: 0,
    speed: 0,
    active: false,
  };
  private prevPointerX = 0;
  private prevPointerY = 0;
  private lastPointerMoveTime = 0;

  // WebGL2 / Three.js resources (active when not in Canvas2D fallback)
  private renderer: THREE.WebGLRenderer | null = null;
  private densityScene: THREE.Scene | null = null;
  private screenScene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;

  private densityTarget: THREE.WebGLRenderTarget | null = null;
  private heightTemp: THREE.WebGLRenderTarget | null = null;
  private heightTarget: THREE.WebGLRenderTarget | null = null;
  private targetType: THREE.TextureDataType = THREE.HalfFloatType;

  private quadGeo: THREE.PlaneGeometry | null = null;
  private screenMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null;
  private blurMat: THREE.ShaderMaterial | null = null;
  private displayMat: THREE.ShaderMaterial | null = null;

  private nodeGeo: THREE.PlaneGeometry | null = null;
  private nodeMat: THREE.ShaderMaterial | null = null;
  private nodeMesh: THREE.InstancedMesh | null = null;
  private nodeCentersAttr: THREE.InstancedBufferAttribute | null = null;
  private nodeRadiiAttr: THREE.InstancedBufferAttribute | null = null;

  private edgeGeo: THREE.PlaneGeometry | null = null;
  private edgeMat: THREE.ShaderMaterial | null = null;
  private edgeMesh: THREE.InstancedMesh | null = null;
  private edgeStartAttr: THREE.InstancedBufferAttribute | null = null;
  private edgeEndAttr: THREE.InstancedBufferAttribute | null = null;
  private edgeParamsAttr: THREE.InstancedBufferAttribute | null = null;

  // Canvas2D fallback context
  private ctx2d: CanvasRenderingContext2D | null = null;

  private resizeObserver: ResizeObserver | null = null;
  private reducedMotionQuery: MediaQueryList | null = null;
  private avoidRectRafId = 0;

  constructor(container: HTMLElement, initialConfig: Partial<FluidConfig> = {}) {
    this.container = container;
    this.config = { ...DEFAULT_FLUID_CONFIG, ...initialConfig };
    this.isTouchDevice = detectTouchDevice();

    this.canvas = this.createCanvasElement();
    this.container.appendChild(this.canvas);

    this.measureContainer();
    this.physics = new GraphPhysics(this.width, this.height, this.getEffectivePhysicsConfig());
    this.physics.setIdleWanderScale(this.isTouchDevice ? 1.4 : 1.0);
    this.refreshAvoidRects();
    this.physics.settle(24);

    this.reducedMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const prefersReduced = this.reducedMotionQuery?.matches ?? false;

    if (prefersReduced || !this.initWebGL()) {
      this.activateFallback();
    } else {
      this.renderFrame();
    }

    this.bindEvents();
    this.isPaused = document.hidden;
    const now = performance.now();
    this.lastTimestamp = now;
    this.qualityWindowStart = now;

    if (!this.isFallbackMode && !this.isPaused) {
      this.scheduleNextFrame();
    }
  }

  public updateConfig(next: Partial<FluidConfig>): void {
    this.config = { ...this.config, ...next };
    this.physics.updateConfig(this.getEffectivePhysicsConfig());

    if (this.isFallbackMode) {
      this.drawFallbackStatic();
    }
  }

  public resetGraph(): void {
    if (this.isDisposed) return;
    this.physics.updateConfig(this.getEffectivePhysicsConfig());
    this.physics.rebuildGraph();
    this.refreshAvoidRects();
    this.physics.settle(24);
    if (this.isFallbackMode) {
      this.drawFallbackStatic();
    } else {
      this.renderFrame();
    }
  }

  public triggerShockwave(x?: number, y?: number): void {
    if (this.isDisposed || this.isFallbackMode) return;
    this.physics.applyClickImpulse(x ?? this.width * 0.5, y ?? this.height * 0.5);
  }

  public requestAvoidRectsRefresh = (): void => {
    if (this.isDisposed || this.avoidRectRafId) return;
    this.avoidRectRafId = requestAnimationFrame(() => {
      this.avoidRectRafId = 0;
      if (!this.isDisposed) {
        this.refreshAvoidRects();
      }
    });
  };

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    this.cancelScheduledFrame();
    if (this.avoidRectRafId) {
      cancelAnimationFrame(this.avoidRectRafId);
      this.avoidRectRafId = 0;
    }
    this.unbindEvents();
    this.disposeWebGL();

    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }

  private createCanvasElement(): HTMLCanvasElement {
    const el = document.createElement('canvas');
    el.style.position = 'fixed';
    el.style.inset = '0';
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.display = 'block';
    el.style.pointerEvents = 'none';
    el.style.zIndex = '0';
    return el;
  }

  private getEffectivePhysicsConfig(): GraphPhysicsConfig {
    const isNarrow = this.width < 768;
    const mobileScale = isNarrow ? THREE.MathUtils.clamp(this.width / 768, 0.56, 0.85) : 1.0;

    const baseClusters = isNarrow
      ? Math.max(4, Math.min(this.config.clusterCount, Math.round(this.config.clusterCount * (8 / 18))))
      : this.config.clusterCount;

    const minClusters = isNarrow ? 4 : 6;
    const effectiveClusters = Math.max(minClusters, baseClusters - this.clusterReduction);

    return {
      clusterCount: effectiveClusters,
      nodesPerCluster: this.config.nodesPerCluster,
      nodeSize: this.config.nodeSize * mobileScale,
      edgeThickness: this.config.edgeThickness,
      cursorRepelStrength: this.config.cursorRepelStrength,
      cursorRadius: this.config.cursorRadius * mobileScale,
      mutualRepelStrength: this.config.mutualRepelStrength,
      edgeSpringStiffness: this.config.edgeSpringStiffness,
      damping: this.config.damping,
    };
  }

  private measureContainer(): void {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width || window.innerWidth));
    this.height = Math.max(1, Math.floor(rect.height || window.innerHeight));
    this.dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  }

  private initWebGL(): boolean {
    let gl2: WebGL2RenderingContext | null = null;
    try {
      gl2 = this.canvas.getContext('webgl2', {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });
    } catch {
      gl2 = null;
    }

    if (!gl2) return false;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        context: gl2,
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return false;
    }

    if (!this.renderer.capabilities.isWebGL2) {
      this.disposeWebGL();
      return false;
    }

    gl2.getExtension('EXT_color_buffer_float');
    gl2.getExtension('EXT_color_buffer_half_float');
    gl2.getExtension('OES_texture_float_linear');
    gl2.getExtension('OES_texture_half_float_linear');

    const supportedType = this.probeFloatTargetType();
    if (supportedType === null) {
      this.disposeWebGL();
      return false;
    }
    this.targetType = supportedType;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.densityScene = new THREE.Scene();
    this.screenScene = new THREE.Scene();

    this.createRenderTargets();
    this.createInstancedGeometryAndMaterials();
    this.createScreenPassResources();

    return true;
  }

  private probeFloatTargetType(): THREE.TextureDataType | null {
    if (!this.renderer) return null;
    const candidates: THREE.TextureDataType[] = [THREE.HalfFloatType, THREE.FloatType];
    const gl = this.renderer.getContext();

    for (const type of candidates) {
      const rt = new THREE.WebGLRenderTarget(4, 4, {
        type,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      });

      let ok = false;
      try {
        this.renderer.setRenderTarget(rt);
        ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      } catch {
        ok = false;
      } finally {
        this.renderer.setRenderTarget(null);
        rt.dispose();
      }

      if (ok) return type;
    }

    return null;
  }

  private createRenderTargets(): void {
    const scale = this.densityResolutionScale;
    const targetW = Math.max(64, Math.floor(this.width * this.dpr * scale));
    const targetH = Math.max(64, Math.floor(this.height * this.dpr * scale));

    const opts: THREE.RenderTargetOptions = {
      type: this.targetType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    };

    this.densityTarget = new THREE.WebGLRenderTarget(targetW, targetH, opts);
    this.heightTemp = new THREE.WebGLRenderTarget(targetW, targetH, opts);
    this.heightTarget = new THREE.WebGLRenderTarget(targetW, targetH, opts);
  }

  private createInstancedGeometryAndMaterials(): void {
    if (!this.densityScene) return;

    this.nodeGeo = new THREE.PlaneGeometry(2, 2);

    const centers = new Float32Array(MAX_NODES * 2);
    const radii = new Float32Array(MAX_NODES);
    this.nodeCentersAttr = new THREE.InstancedBufferAttribute(centers, 2);
    this.nodeCentersAttr.setUsage(THREE.DynamicDrawUsage);
    this.nodeRadiiAttr = new THREE.InstancedBufferAttribute(radii, 1);
    this.nodeRadiiAttr.setUsage(THREE.DynamicDrawUsage);

    this.nodeGeo.setAttribute('aCenter', this.nodeCentersAttr);
    this.nodeGeo.setAttribute('aRadius', this.nodeRadiiAttr);

    this.nodeMat = new THREE.ShaderMaterial({
      vertexShader: nodeMetaballVertexShader,
      fragmentShader: nodeMetaballFragmentShader,
      uniforms: {
        uViewport: { value: new THREE.Vector2(this.width, this.height) },
      },
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    this.nodeMesh = new THREE.InstancedMesh(this.nodeGeo, this.nodeMat, MAX_NODES);
    this.nodeMesh.count = 0;
    this.nodeMesh.frustumCulled = false;
    this.densityScene.add(this.nodeMesh);

    this.edgeGeo = new THREE.PlaneGeometry(1, 2);

    const starts = new Float32Array(MAX_EDGE_INSTANCES * 2);
    const ends = new Float32Array(MAX_EDGE_INSTANCES * 2);
    const params = new Float32Array(MAX_EDGE_INSTANCES * 4);
    this.edgeStartAttr = new THREE.InstancedBufferAttribute(starts, 2);
    this.edgeStartAttr.setUsage(THREE.DynamicDrawUsage);
    this.edgeEndAttr = new THREE.InstancedBufferAttribute(ends, 2);
    this.edgeEndAttr.setUsage(THREE.DynamicDrawUsage);
    this.edgeParamsAttr = new THREE.InstancedBufferAttribute(params, 4);
    this.edgeParamsAttr.setUsage(THREE.DynamicDrawUsage);

    this.edgeGeo.setAttribute('aStart', this.edgeStartAttr);
    this.edgeGeo.setAttribute('aEnd', this.edgeEndAttr);
    this.edgeGeo.setAttribute('aParams', this.edgeParamsAttr);

    this.edgeMat = new THREE.ShaderMaterial({
      vertexShader: edgeTendrilVertexShader,
      fragmentShader: edgeTendrilFragmentShader,
      uniforms: {
        uViewport: { value: new THREE.Vector2(this.width, this.height) },
      },
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    this.edgeMesh = new THREE.InstancedMesh(this.edgeGeo, this.edgeMat, MAX_EDGE_INSTANCES);
    this.edgeMesh.count = 0;
    this.edgeMesh.frustumCulled = false;
    this.densityScene.add(this.edgeMesh);
  }

  private createScreenPassResources(): void {
    if (!this.screenScene) return;

    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: heightBlurFragmentShader,
      uniforms: {
        texelSize: { value: new THREE.Vector2() },
        uSource: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uRadius: { value: 1.35 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.displayMat = new THREE.ShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: displayFragmentShader,
      uniforms: {
        texelSize: { value: new THREE.Vector2() },
        heightTexelSize: { value: new THREE.Vector2() },
        uDensity: { value: null },
        uHeight: { value: null },
        uAspectRatio: { value: this.width / Math.max(this.height, 1) },
        uTime: { value: 0 },
        uThreshold: { value: this.config.threshold },
        uEdgeSoftness: { value: this.config.edgeSoftness },
        uSpecularIntensity: { value: this.config.specularIntensity },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.screenMesh = new THREE.Mesh(this.quadGeo, this.displayMat);
    this.screenMesh.frustumCulled = false;
    this.screenScene.add(this.screenMesh);
  }

  private replaceCanvasElement(): void {
    const nextCanvas = this.createCanvasElement();

    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (this.canvas.parentNode === this.container) {
      this.container.replaceChild(nextCanvas, this.canvas);
    }
    this.canvas = nextCanvas;
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private activateFallback(): void {
    this.disposeWebGL();
    this.isFallbackMode = true;
    this.cancelScheduledFrame();

    let ctx = this.canvas.getContext('2d');
    if (!ctx) {
      this.replaceCanvasElement();
      ctx = this.canvas.getContext('2d');
    }
    this.ctx2d = ctx;
    this.drawFallbackStatic();
  }

  private drawFallbackStatic(): void {
    if (!this.ctx2d) return;
    this.measureContainer();

    const pixelW = Math.max(1, Math.floor(this.width * this.dpr));
    const pixelH = Math.max(1, Math.floor(this.height * this.dpr));
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }

    const ctx = this.ctx2d;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    ctx.fillStyle = '#0b0b0c';
    ctx.fillRect(0, 0, this.width, this.height);

    const nodes = this.physics.nodes;
    const edges = this.physics.edges;

    ctx.strokeStyle = 'rgba(232, 236, 242, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (e.snapped) continue;
      const a = nodes[e.a];
      const b = nodes[e.b];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(238, 240, 245, 0.85)';
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const r = Math.max(2.5, n.radius * 0.22);
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private syncInstancedBuffers(): void {
    if (
      !this.nodeMesh ||
      !this.nodeCentersAttr ||
      !this.nodeRadiiAttr ||
      !this.edgeMesh ||
      !this.edgeStartAttr ||
      !this.edgeEndAttr ||
      !this.edgeParamsAttr
    ) {
      return;
    }

    const nodes = this.physics.nodes;
    const nodeCount = Math.min(nodes.length, MAX_NODES);
    const centersArr = this.nodeCentersAttr.array as Float32Array;
    const radiiArr = this.nodeRadiiAttr.array as Float32Array;

    for (let i = 0; i < nodeCount; i++) {
      const n = nodes[i];
      centersArr[i * 2] = n.x;
      centersArr[i * 2 + 1] = n.y;
      radiiArr[i] = n.radius;
    }
    this.nodeMesh.count = nodeCount;
    this.nodeCentersAttr.needsUpdate = true;
    this.nodeRadiiAttr.needsUpdate = true;

    const edges = this.physics.edges;
    const startsArr = this.edgeStartAttr.array as Float32Array;
    const endsArr = this.edgeEndAttr.array as Float32Array;
    const paramsArr = this.edgeParamsAttr.array as Float32Array;

    let edgeInst = 0;
    const baseHalfW = Math.max(1.5, this.config.edgeThickness * 0.5);

    const pushEdge = (
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      endHalfW: number,
      midHalfW: number,
      intensity: number,
      isRetracting: number
    ) => {
      if (edgeInst >= MAX_EDGE_INSTANCES) return;
      const i2 = edgeInst * 2;
      const i4 = edgeInst * 4;
      startsArr[i2] = sx;
      startsArr[i2 + 1] = sy;
      endsArr[i2] = ex;
      endsArr[i2 + 1] = ey;
      paramsArr[i4] = endHalfW;
      paramsArr[i4 + 1] = midHalfW;
      paramsArr[i4 + 2] = intensity;
      paramsArr[i4 + 3] = isRetracting;
      edgeInst++;
    };

    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const a = nodes[e.a];
      const b = nodes[e.b];

      if (!e.snapped) {
        const stretchExcess = Math.max(0, e.stretch - 1.0);
        const thinFactor = 1.0 / (1.0 + stretchExcess * 1.15);
        const endHW = baseHalfW * 1.08;
        const midHW = Math.max(1.2, baseHalfW * 0.72 * thinFactor);
        const intensity = THREE.MathUtils.clamp(0.95 - stretchExcess * 0.16, 0.55, 0.98);
        pushEdge(a.x, a.y, b.x, b.y, endHW, midHW, intensity, 0.0);
      } else if (e.retract > 0.02) {
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const retractEndAx = a.x + (mx - a.x) * e.retract;
        const retractEndAy = a.y + (my - a.y) * e.retract;
        const retractEndBx = b.x + (mx - b.x) * e.retract;
        const retractEndBy = b.y + (my - b.y) * e.retract;

        const endHW = baseHalfW * (0.55 + 0.45 * e.retract);
        const midHW = Math.max(1.0, baseHalfW * 0.42 * e.retract);
        const intensity = 0.85 * e.retract;

        pushEdge(a.x, a.y, retractEndAx, retractEndAy, endHW, midHW, intensity, 1.0);
        pushEdge(b.x, b.y, retractEndBx, retractEndBy, endHW, midHW, intensity, 1.0);
      }
    }

    this.edgeMesh.count = edgeInst;
    this.edgeStartAttr.needsUpdate = true;
    this.edgeEndAttr.needsUpdate = true;
    this.edgeParamsAttr.needsUpdate = true;
  }

  private renderFrame(): void {
    if (
      !this.renderer ||
      !this.camera ||
      !this.densityScene ||
      !this.screenScene ||
      !this.densityTarget ||
      !this.heightTemp ||
      !this.heightTarget ||
      !this.nodeMat ||
      !this.edgeMat ||
      !this.blurMat ||
      !this.displayMat ||
      !this.screenMesh
    ) {
      return;
    }

    this.syncInstancedBuffers();

    this.nodeMat.uniforms.uViewport.value.set(this.width, this.height);
    this.edgeMat.uniforms.uViewport.value.set(this.width, this.height);

    this.renderer.setRenderTarget(this.densityTarget);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear(true, false, false);
    this.renderer.render(this.densityScene, this.camera);

    const texelX = 1 / this.heightTarget.width;
    const texelY = 1 / this.heightTarget.height;
    this.screenMesh.material = this.blurMat;

    this.blurMat.uniforms.texelSize.value.set(texelX, texelY);
    this.blurMat.uniforms.uSource.value = this.densityTarget.texture;
    this.blurMat.uniforms.uDirection.value.set(1, 0);
    this.renderer.setRenderTarget(this.heightTemp);
    this.renderer.render(this.screenScene, this.camera);

    this.blurMat.uniforms.uSource.value = this.heightTemp.texture;
    this.blurMat.uniforms.uDirection.value.set(0, 1);
    this.renderer.setRenderTarget(this.heightTarget);
    this.renderer.render(this.screenScene, this.camera);

    this.screenMesh.material = this.displayMat;
    this.displayMat.uniforms.texelSize.value.set(texelX, texelY);
    this.displayMat.uniforms.heightTexelSize.value.set(texelX, texelY);
    this.displayMat.uniforms.uDensity.value = this.densityTarget.texture;
    this.displayMat.uniforms.uHeight.value = this.heightTarget.texture;
    this.displayMat.uniforms.uAspectRatio.value = this.width / Math.max(this.height, 1);
    this.displayMat.uniforms.uTime.value = this.simTime;
    this.displayMat.uniforms.uThreshold.value = this.config.threshold;
    this.displayMat.uniforms.uEdgeSoftness.value = this.config.edgeSoftness;
    this.displayMat.uniforms.uSpecularIntensity.value = this.config.specularIntensity;

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.screenScene, this.camera);
  }

  private recordFrameQualitySample(now: number, sampleMs: number): void {
    // Max step-down ceiling keeps sensible minimum clusters and density resolution
    if (this.qualityStep >= 4) return;

    this.frameTimeSamples.push({ time: now, ms: sampleMs });
    const cutoff = now - QUALITY_WINDOW_MS;
    while (this.frameTimeSamples.length > 0 && this.frameTimeSamples[0].time < cutoff) {
      this.frameTimeSamples.shift();
    }

    if (now - this.qualityWindowStart < QUALITY_WINDOW_MS) return;
    if (this.frameTimeSamples.length < 12) return;

    let sum = 0;
    for (let i = 0; i < this.frameTimeSamples.length; i++) {
      sum += this.frameTimeSamples[i].ms;
    }
    const avgMs = sum / this.frameTimeSamples.length;

    if (avgMs > FRAME_TIME_THRESHOLD_MS) {
      this.stepDownQuality(now);
    }
  }

  private stepDownQuality(now: number): void {
    this.qualityStep += 1;
    this.frameTimeSamples.length = 0;
    this.qualityWindowStart = now;

    if (this.qualityStep === 1) {
      this.densityResolutionScale = 0.375;
      this.rebuildRenderTargets();
    } else if (this.qualityStep === 2) {
      this.densityResolutionScale = 0.28;
      this.rebuildRenderTargets();
    } else {
      this.clusterReduction += 3;
      this.physics.updateConfig(this.getEffectivePhysicsConfig());
    }
  }

  private rebuildRenderTargets(): void {
    if (!this.renderer || this.isContextLost || this.isFallbackMode) return;
    this.densityTarget?.dispose();
    this.heightTemp?.dispose();
    this.heightTarget?.dispose();
    this.createRenderTargets();
  }

  private tick = (now: number): void => {
    if (this.isDisposed || this.isPaused || this.isContextLost || this.isFallbackMode) return;

    const frameStart = performance.now();
    const rawDtMs = now - this.lastTimestamp;
    this.lastTimestamp = now;
    const rawDt = rawDtMs * 0.001;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.033);
    this.simTime += dt;

    this.pointer.speed *= Math.exp(-8.5 * dt);

    this.physics.step(dt, this.pointer);
    this.renderFrame();

    const sampleMs = this.isSoftwareGl ? performance.now() - frameStart : rawDtMs;
    if (sampleMs < 250) {
      this.recordFrameQualitySample(now, sampleMs);
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.isDisposed || this.isPaused || this.isContextLost || this.isFallbackMode) return;

    if (this.isSoftwareGl && this.renderer) {
      this.afterDraw(() => {
        if (!this.isDisposed && !this.isPaused && !this.isContextLost && !this.isFallbackMode) {
          this.tick(performance.now());
        }
      });
    } else {
      this.isTimeoutFrame = false;
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.isDisposed || this.isPaused || this.isContextLost || this.isFallbackMode) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private cancelScheduledFrame(): void {
    if (this.frameId) {
      if (this.isTimeoutFrame) {
        clearTimeout(this.frameId);
      } else {
        cancelAnimationFrame(this.frameId);
      }
      this.frameId = 0;
    }
  }

  private refreshAvoidRects = (): void => {
    const containerRect = this.container.getBoundingClientRect();
    const elements = document.querySelectorAll('[data-fluid-avoid]');
    const rects: AvoidRect[] = [];
    elements.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const rawPad = Number(el.getAttribute('data-fluid-avoid-pad') || '0');
      const pad = Number.isFinite(rawPad) && rawPad > 0 ? rawPad : 0;
      rects.push({
        left: r.left - containerRect.left - pad,
        top: r.top - containerRect.top - pad,
        right: r.right - containerRect.left + pad,
        bottom: r.bottom - containerRect.top + pad,
      });
    });
    this.physics.setAvoidRects(rects);
  };

  private toContainerCoords(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.container.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  private updatePointerCoords(clientX: number, clientY: number): void {
    const { x, y } = this.toContainerCoords(clientX, clientY);
    const now = performance.now();
    const dt = Math.max((now - this.lastPointerMoveTime) * 0.001, 0.004);

    if (!this.pointer.active) {
      this.prevPointerX = x;
      this.prevPointerY = y;
      this.pointer.active = true;
    } else {
      this.prevPointerX = this.pointer.x;
      this.prevPointerY = this.pointer.y;
    }

    this.pointer.x = x;
    this.pointer.y = y;

    const dist = Math.hypot(x - this.prevPointerX, y - this.prevPointerY);
    const instSpeed = dist / dt;
    this.pointer.speed = THREE.MathUtils.lerp(
      this.pointer.speed,
      Math.min(instSpeed, 2800),
      0.45
    );
    this.lastPointerMoveTime = now;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.updatePointerCoords(e.clientX, e.clientY);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-fluid-avoid], button, input, label, select, textarea, a')) {
      return;
    }

    const { x, y } = this.toContainerCoords(e.clientX, e.clientY);
    this.pointer.x = x;
    this.pointer.y = y;
    this.prevPointerX = x;
    this.prevPointerY = y;
    this.pointer.active = true;
    this.lastPointerMoveTime = performance.now();

    if (!this.isFallbackMode) {
      this.physics.applyClickImpulse(x, y);
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (!this.isTouchDevice) {
      this.isTouchDevice = true;
      this.physics.setIdleWanderScale(1.4);
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-fluid-avoid], button, input, label, select, textarea, a')) {
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    const { x, y } = this.toContainerCoords(touch.clientX, touch.clientY);
    this.pointer.x = x;
    this.pointer.y = y;
    this.prevPointerX = x;
    this.prevPointerY = y;
    this.pointer.active = true;
    this.lastPointerMoveTime = performance.now();

    if (!this.isFallbackMode) {
      this.physics.applyClickImpulse(x, y);
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    const touch = e.touches[0];
    if (!touch) return;
    this.updatePointerCoords(touch.clientX, touch.clientY);
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (e.touches.length === 0) {
      this.pointer.active = false;
    }
  };

  private handlePointerLeave = (): void => {
    this.pointer.active = false;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.isPaused = true;
      this.cancelScheduledFrame();
    } else {
      this.isPaused = false;
      const now = performance.now();
      this.lastTimestamp = now;
      this.qualityWindowStart = now;
      this.frameTimeSamples.length = 0;
      if (!this.isFallbackMode) {
        this.scheduleNextFrame();
      }
    }
  };

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const prevNarrow = this.width < 768;
    this.measureContainer();
    const nextNarrow = this.width < 768;

    this.physics.resize(this.width, this.height);
    if (prevNarrow !== nextNarrow || nextNarrow) {
      this.physics.updateConfig(this.getEffectivePhysicsConfig());
    }
    this.refreshAvoidRects();

    if (this.isFallbackMode) {
      this.drawFallbackStatic();
      return;
    }

    if (this.renderer && !this.isContextLost) {
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.width, this.height, false);
      this.rebuildRenderTargets();
      this.renderFrame();
    }
  };

  private handleReducedMotionChange = (e: MediaQueryListEvent): void => {
    if (e.matches && !this.isFallbackMode) {
      this.activateFallback();
    } else if (!e.matches && this.isFallbackMode) {
      this.isFallbackMode = false;
      this.ctx2d = null;
      this.replaceCanvasElement();
      if (!this.initWebGL()) {
        this.activateFallback();
      } else {
        const now = performance.now();
        this.lastTimestamp = now;
        this.qualityWindowStart = now;
        this.frameTimeSamples.length = 0;
        this.renderFrame();
        if (!this.isPaused) this.scheduleNextFrame();
      }
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.isContextLost = true;
    this.cancelScheduledFrame();
  };

  private handleContextRestored = (): void => {
    this.isContextLost = false;
    this.disposeWebGL();
    if (!this.initWebGL()) {
      this.activateFallback();
      return;
    }
    const now = performance.now();
    this.lastTimestamp = now;
    this.qualityWindowStart = now;
    this.frameTimeSamples.length = 0;
    this.renderFrame();
    if (!this.isPaused) {
      this.scheduleNextFrame();
    }
  };

  private bindEvents(): void {
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    window.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    window.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', this.handleTouchEnd, { passive: true });
    window.addEventListener('blur', this.handlePointerLeave);
    document.documentElement.addEventListener('mouseleave', this.handlePointerLeave);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('scroll', this.requestAvoidRectsRefresh, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.reducedMotionQuery?.addEventListener('change', this.handleReducedMotionChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('touchstart', this.handleTouchStart);
    window.removeEventListener('touchmove', this.handleTouchMove);
    window.removeEventListener('touchend', this.handleTouchEnd);
    window.removeEventListener('touchcancel', this.handleTouchEnd);
    window.removeEventListener('blur', this.handlePointerLeave);
    document.documentElement.removeEventListener('mouseleave', this.handlePointerLeave);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('scroll', this.requestAvoidRectsRefresh, true);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.reducedMotionQuery?.removeEventListener('change', this.handleReducedMotionChange);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private disposeWebGL(): void {
    this.densityTarget?.dispose();
    this.heightTemp?.dispose();
    this.heightTarget?.dispose();
    this.densityTarget = null;
    this.heightTemp = null;
    this.heightTarget = null;

    this.quadGeo?.dispose();
    this.nodeGeo?.dispose();
    this.edgeGeo?.dispose();
    this.quadGeo = null;
    this.nodeGeo = null;
    this.edgeGeo = null;

    this.blurMat?.dispose();
    this.displayMat?.dispose();
    this.nodeMat?.dispose();
    this.edgeMat?.dispose();
    this.blurMat = null;
    this.displayMat = null;
    this.nodeMat = null;
    this.edgeMat = null;

    this.renderer?.dispose();
    this.renderer = null;
    this.densityScene = null;
    this.screenScene = null;
    this.camera = null;
  }
}
