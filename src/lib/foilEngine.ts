export type FoilColorMode = "light" | "dark" | "auto";
export type FoilRenderMode = "webgl" | "css";

export interface FoilEngineConfig {
  mode: FoilColorMode;
  renderMode: FoilRenderMode;
  stripeDensity: number;
  waveFrequency: number;
  iridescenceStrength: number;
  fadeTop: number;
  autoSway: boolean;
  interactive: boolean;
}

export interface FoilEngineOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  config: FoilEngineConfig;
  onFallbackChange: (isFallback: boolean) => void;
  onResolvedDarkChange: (isDark: boolean) => void;
}

export interface FoilEngineHandle {
  update: (nextConfig: FoilEngineConfig) => void;
  destroy: () => void;
}

/**
 * Default optical preset (V2 · Micro-Etch):
 * High-density 45deg micro-grating with restrained thin-film interference
 * and clean top fade for legibility on both cards and Hero sections.
 */
export const DEFAULT_FOIL_CONFIG: FoilEngineConfig = {
  mode: "auto",
  renderMode: "webgl",
  stripeDensity: 155,
  waveFrequency: 1.8,
  iridescenceStrength: 0.72,
  fadeTop: 0.72,
  autoSway: true,
  interactive: true,
};

const VERTEX_SHADER_SOURCE = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SOURCE = `
  precision mediump float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_tilt;
  uniform float u_dark;
  uniform float u_stripeDensity;
  uniform float u_waveFreq;
  uniform float u_strength;
  uniform float u_fadeTop;

  void main() {
    vec2 res = max(u_resolution, vec2(1.0));
    vec2 uv = gl_FragCoord.xy / res;
    float aspect = res.x / res.y;
    vec2 p = vec2(uv.x * aspect, uv.y);

    // 45-deg micro-grating (bottom-left to top-right '/')
    float diag = (p.x - p.y) * u_stripeDensity;
    float gratingWave = 0.5 + 0.5 * sin(diag * 6.2831853);
    float rib = mix(0.22, 1.0, smoothstep(0.15, 0.85, gratingWave));

    // Low-frequency wave height field
    float phase = u_time * 0.45 + u_tilt.x * 1.4 - u_tilt.y * 0.9;
    float w1 = sin(p.x * u_waveFreq * 2.1 + p.y * 1.7 + phase);
    float w2 = sin(p.x * u_waveFreq * 1.2 - p.y * u_waveFreq * 2.6 - phase * 0.75 + w1 * 0.85);
    float ridge = abs(w1 * 0.55 + w2 * 0.45);

    // Thin-film interference spectrum
    float spectrumPhase = (p.x * 0.52 - p.y * 0.34) + (w1 + w2) * 0.28 + u_tilt.x * 0.55;
    vec3 rainbow = 0.54 + 0.46 * cos(6.2831853 * (spectrumPhase + vec3(0.06, 0.36, 0.69)));
    rainbow = mix(rainbow, vec3(1.0), 0.16);

    // Top vertical fade to base color
    float verticalMask = smoothstep(0.0, max(0.05, u_fadeTop), 1.0 - uv.y);

    // Light mode: Pearl Security Foil
    float strength = clamp(u_strength, 0.0, 1.5);
    float mask = verticalMask * (0.35 + 0.65 * smoothstep(0.05, 0.95, ridge)) * rib * strength;
    vec3 lightColor = mix(vec3(1.0), rainbow, clamp(mask * 0.72, 0.0, 0.88));
    float sheen = pow(max(0.0, 1.0 - ridge), 4.0) * verticalMask * gratingWave * 0.19;
    lightColor = min(vec3(1.0), lightColor + vec3(sheen));

    // Dark mode: Obsidian AR Coating (#0C0D10 base, narrow cool iridescence on ridges)
    vec3 darkBase = vec3(0.047, 0.051, 0.063);
    float darkRidge = pow(max(0.0, 1.0 - ridge), 2.5);
    vec3 darkIridescence = rainbow * vec3(0.70, 0.86, 1.0);
    vec3 darkColor = darkBase + darkIridescence * verticalMask * rib * darkRidge * strength * 0.42;
    darkColor += vec3(sheen * 0.35);

    vec3 color = mix(lightColor, darkColor, u_dark);
    gl_FragColor = vec4(color, 1.0);
  }
`;

interface UniformLocations {
  resolution: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  tilt: WebGLUniformLocation | null;
  dark: WebGLUniformLocation | null;
  stripeDensity: WebGLUniformLocation | null;
  waveFreq: WebGLUniformLocation | null;
  strength: WebGLUniformLocation | null;
  fadeTop: WebGLUniformLocation | null;
}

interface GlResources {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
  buffer: WebGLBuffer;
  uniforms: UniformLocations;
}

const compileShader = (
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

const initGlResources = (canvas: HTMLCanvasElement): GlResources | null => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const posLocation = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(posLocation);
  gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

  return {
    gl,
    program,
    vertexShader,
    fragmentShader,
    buffer,
    uniforms: {
      resolution: gl.getUniformLocation(program, "u_resolution"),
      time: gl.getUniformLocation(program, "u_time"),
      tilt: gl.getUniformLocation(program, "u_tilt"),
      dark: gl.getUniformLocation(program, "u_dark"),
      stripeDensity: gl.getUniformLocation(program, "u_stripeDensity"),
      waveFreq: gl.getUniformLocation(program, "u_waveFreq"),
      strength: gl.getUniformLocation(program, "u_strength"),
      fadeTop: gl.getUniformLocation(program, "u_fadeTop"),
    },
  };
};

const disposeGlResources = (res: GlResources): void => {
  res.gl.deleteBuffer(res.buffer);
  res.gl.deleteProgram(res.program);
  res.gl.deleteShader(res.vertexShader);
  res.gl.deleteShader(res.fragmentShader);
};

const clampUnit = (value: number): number => Math.max(-1, Math.min(1, value));

export const createFoilEngine = (options: FoilEngineOptions): FoilEngineHandle => {
  const { canvas, container, onFallbackChange, onResolvedDarkChange } = options;
  let config: FoilEngineConfig = { ...options.config };

  const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
  const reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

  const resolveDark = (): boolean => {
    if (config.mode === "dark") return true;
    if (config.mode === "light") return false;
    const root = document.documentElement;
    if (root.dataset.theme === "dark") return true;
    if (root.dataset.theme === "light") return false;
    if (root.classList.contains("dark")) return true;
    if (root.classList.contains("light")) return false;
    return darkMedia.matches;
  };

  let glRes: GlResources | null = null;
  let isFallback = false;
  let isVisible = true;
  let isFrozen = false;
  let rafId = 0;
  let destroyed = false;

  const startTime = performance.now();
  let resolvedDark = resolveDark();
  let currentDark = resolvedDark ? 1 : 0;
  let targetDark = currentDark;
  const pointerTilt = { x: 0, y: 0 };
  const currentTilt = { x: 0, y: 0 };
  let tiltImpulse = 0;

  const setFallback = (next: boolean): void => {
    isFallback = next;
    onFallbackChange(next);
  };

  const syncCanvasSize = (): void => {
    if (!glRes) return;
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      glRes.gl.viewport(0, 0, width, height);
    }
  };

  const stopLoop = (): void => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const drawFrame = (now: number): void => {
    if (!glRes || isFallback || destroyed) return;
    const { gl, program, uniforms } = glRes;
    const elapsed = (now - startTime) / 1000;
    const reduced = reducedMotionMedia.matches;

    const swayX = config.autoSway && !reduced ? Math.sin(elapsed * 0.55) * 0.26 : 0;
    const swayY = config.autoSway && !reduced ? Math.cos(elapsed * 0.42) * 0.2 : 0;
    tiltImpulse = reduced ? 0 : tiltImpulse * 0.92;
    if (Math.abs(tiltImpulse) < 0.002) tiltImpulse = 0;

    const targetX = (config.interactive ? pointerTilt.x : 0) + swayX + tiltImpulse;
    const targetY = (config.interactive ? pointerTilt.y : 0) + swayY - tiltImpulse * 0.45;

    if (reduced) {
      currentTilt.x = targetX;
      currentTilt.y = targetY;
      currentDark = targetDark;
    } else {
      currentTilt.x += (targetX - currentTilt.x) * 0.08;
      currentTilt.y += (targetY - currentTilt.y) * 0.08;
      currentDark += (targetDark - currentDark) * 0.12;
      if (Math.abs(targetDark - currentDark) < 0.002) {
        currentDark = targetDark;
      }
    }

    gl.useProgram(program);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, reduced ? 0 : elapsed);
    gl.uniform2f(uniforms.tilt, currentTilt.x, currentTilt.y);
    gl.uniform1f(uniforms.dark, currentDark);
    gl.uniform1f(uniforms.stripeDensity, config.stripeDensity);
    gl.uniform1f(uniforms.waveFreq, config.waveFrequency);
    gl.uniform1f(uniforms.strength, config.iridescenceStrength);
    gl.uniform1f(uniforms.fadeTop, config.fadeTop);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const scheduleRender = (): void => {
    if (destroyed || isFallback || !isVisible || isFrozen || rafId) return;
    if (reducedMotionMedia.matches) {
      drawFrame(performance.now());
      return;
    }
    const tick = (now: number): void => {
      if (destroyed || isFallback || !isVisible || isFrozen) {
        rafId = 0;
        return;
      }
      drawFrame(now);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };

  const syncTheme = (instant: boolean): void => {
    const nextDark = resolveDark();
    resolvedDark = nextDark;
    targetDark = nextDark ? 1 : 0;
    onResolvedDarkChange(nextDark);
    if (instant || reducedMotionMedia.matches) {
      currentDark = targetDark;
      drawFrame(performance.now());
      glRes?.gl.flush();
    } else {
      scheduleRender();
    }
  };

  const setupWebGL = (): void => {
    if (config.renderMode === "css") {
      stopLoop();
      setFallback(true);
      return;
    }
    if (!glRes) {
      glRes = initGlResources(canvas);
    }
    if (!glRes) {
      stopLoop();
      setFallback(true);
      return;
    }
    syncCanvasSize();
    setFallback(false);
    scheduleRender();
  };

  const handleContextLost = (event: Event): void => {
    event.preventDefault();
    stopLoop();
    setFallback(true);
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (!config.interactive || isFallback || !isVisible) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    pointerTilt.x = clampUnit((event.clientX - cx) / Math.max(rect.width * 0.5, 1));
    pointerTilt.y = clampUnit((event.clientY - cy) / Math.max(rect.height * 0.5, 1));
  };

  const handleDarkMediaChange = (): void => {
    if (config.mode === "auto") syncTheme(false);
  };

  const handleThemeSnap = (): void => {
    if (config.mode !== "auto") return;
    isFrozen = true;
    stopLoop();
    syncTheme(true);
  };

  const handleThemeDone = (): void => {
    if (config.mode !== "auto") return;
    isFrozen = false;
    if (!reducedMotionMedia.matches) {
      tiltImpulse = resolvedDark ? 1.15 : -1.15;
    }
    scheduleRender();
  };

  const handleReducedMotionChange = (): void => {
    if (reducedMotionMedia.matches) {
      stopLoop();
      drawFrame(performance.now());
    } else {
      scheduleRender();
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    syncCanvasSize();
    if (reducedMotionMedia.matches) drawFrame(performance.now());
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible) {
        scheduleRender();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(container);

  const mutationObserver = new MutationObserver(() => {
    if (config.mode === "auto") {
      syncTheme(document.documentElement.dataset.themeSnap === "true");
    }
  });
  mutationObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });

  canvas.addEventListener("webglcontextlost", handleContextLost);
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("spectrum:theme-snap", handleThemeSnap);
  window.addEventListener("spectrum:theme-done", handleThemeDone);
  darkMedia.addEventListener("change", handleDarkMediaChange);
  reducedMotionMedia.addEventListener("change", handleReducedMotionChange);

  onResolvedDarkChange(resolvedDark);
  setupWebGL();

  return {
    update(nextConfig: FoilEngineConfig): void {
      if (destroyed) return;
      const renderModeChanged = config.renderMode !== nextConfig.renderMode;
      config = { ...nextConfig };
      syncTheme(false);
      if (renderModeChanged) {
        setupWebGL();
      } else if (reducedMotionMedia.matches) {
        drawFrame(performance.now());
      } else {
        scheduleRender();
      }
    },
    destroy(): void {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      mutationObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("spectrum:theme-snap", handleThemeSnap);
      window.removeEventListener("spectrum:theme-done", handleThemeDone);
      darkMedia.removeEventListener("change", handleDarkMediaChange);
      reducedMotionMedia.removeEventListener("change", handleReducedMotionChange);
      if (glRes) {
        disposeGlResources(glRes);
        glRes = null;
      }
    },
  };
};
