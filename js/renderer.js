/* =====================================================================
 * MİNECRAFT — Saf WebGL 1.0 Voxel + Kutu (Steve/Canavar) Renderer (renderer.js)
 * Ek kütüphane YOK. 100% çevrimdışı, hızlı chunk render + 3D canlı modeller.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  // Basit 4x4 matris yardımcıları
  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0,
    ]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4View(eyeX, eyeY, eyeZ, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    // ileri vektör: (-sin(yaw)*cos(pitch), sin(pitch), -cos(yaw)*cos(pitch))
    const fx = -sy * cp, fy = sp, fz = -cy * cp;
    // sağ vektör = normalize(forward x up)
    const rx = cy, ry = 0, rz = -sy;
    // kamera up = right x forward
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;

    return new Float32Array([
      rx, ux, -fx, 0,
      ry, uy, -fy, 0,
      rz, uz, -fz, 0,
      -(rx * eyeX + ry * eyeY + rz * eyeZ),
      -(ux * eyeX + uy * eyeY + uz * eyeZ),
      (fx * eyeX + fy * eyeY + fz * eyeZ),
      1,
    ]);
  }

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function makeProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Link error:', gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  const VOXEL_VS = `
    attribute vec3 aPos;
    attribute vec2 aUv;
    attribute float aShade;
    attribute float aGlow;
    uniform mat4 uVP;
    varying vec2 vUv;
    varying float vShade;
    varying float vGlow;
    varying float vDist;
    varying vec3 vWorldPos;
    void main() {
      vUv = aUv;
      vShade = aShade;
      vGlow = aGlow;
      vWorldPos = aPos;
      vec4 pos = uVP * vec4(aPos, 1.0);
      vDist = pos.w;
      gl_Position = pos;
    }
  `;

  const VOXEL_FS = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform float uSun;
    uniform vec3 uLights[16];
    uniform float uLightFlicker;
    varying vec2 vUv;
    varying float vShade;
    varying float vGlow;
    varying float vDist;
    varying vec3 vWorldPos;
    void main() {
      vec4 col = texture2D(uTex, vUv);
      if (col.a < 0.12) discard;

      // Gerçek dinamik meşale / ışık taşı / lav aydınlatması!
      float torchLight = 0.0;
      for (int i = 0; i < 16; i++) {
        vec3 lpos = uLights[i];
        if (lpos.y > -50.0) {
          float d = distance(vWorldPos, lpos);
          float att = clamp(1.0 - d / (9.8 + uLightFlicker), 0.0, 1.0);
          torchLight += att * att * 0.92;
        }
      }
      torchLight = min(torchLight, 1.15);

      float ambient = max(0.08, uSun * vShade);
      vec3 torchTint = vec3(1.0, 0.84, 0.56) * torchLight * vShade;
      vec3 lit = col.rgb * (ambient + torchTint);
      if (vGlow > 0.5) {
        lit = mix(lit, col.rgb * 1.15, 0.85);
      }

      float fog = clamp((vDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0);
      gl_FragColor = vec4(mix(lit, uFogColor, fog), col.a);
    }
  `;

  const COLOR_VS = `
    attribute vec3 aPos;
    uniform mat4 uMVP;
    void main() {
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `;

  const COLOR_FS = `
    precision mediump float;
    uniform vec4 uColor;
    void main() {
      gl_FragColor = uColor;
    }
  `;

  // Birim küp [-0.5..0.5] üçgenleri (36 köşe)
  const UNIT_BOX = new Float32Array([
    // +Z
    -0.5,-0.5, 0.5,  0.5,-0.5, 0.5,  0.5, 0.5, 0.5,
    -0.5,-0.5, 0.5,  0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    // -Z
     0.5,-0.5,-0.5, -0.5,-0.5,-0.5, -0.5, 0.5,-0.5,
     0.5,-0.5,-0.5, -0.5, 0.5,-0.5,  0.5, 0.5,-0.5,
    // +Y
    -0.5, 0.5, 0.5,  0.5, 0.5, 0.5,  0.5, 0.5,-0.5,
    -0.5, 0.5, 0.5,  0.5, 0.5,-0.5, -0.5, 0.5,-0.5,
    // -Y
    -0.5,-0.5,-0.5,  0.5,-0.5,-0.5,  0.5,-0.5, 0.5,
    -0.5,-0.5,-0.5,  0.5,-0.5, 0.5, -0.5,-0.5, 0.5,
    // +X
     0.5,-0.5, 0.5,  0.5,-0.5,-0.5,  0.5, 0.5,-0.5,
     0.5,-0.5, 0.5,  0.5, 0.5,-0.5,  0.5, 0.5, 0.5,
    // -X
    -0.5,-0.5,-0.5, -0.5,-0.5, 0.5, -0.5, 0.5, 0.5,
    -0.5,-0.5,-0.5, -0.5, 0.5, 0.5, -0.5, 0.5,-0.5,
  ]);

  // Birim küp çizgi çerçevesi [0..1]
  const WIRE_BOX = new Float32Array([
    0,0,0, 1,0,0,  1,0,0, 1,0,1,  1,0,1, 0,0,1,  0,0,1, 0,0,0,
    0,1,0, 1,1,0,  1,1,0, 1,1,1,  1,1,1, 0,1,1,  0,1,1, 0,1,0,
    0,0,0, 0,1,0,  1,0,0, 1,1,0,  1,0,1, 1,1,1,  0,0,1, 0,1,1,
  ]);

  function hexToVec4(hex, a = 1) {
    if (!hex || hex[0] !== '#') return [1, 1, 1, a];
    return [
      parseInt(hex.slice(1, 3), 16) / 255,
      parseInt(hex.slice(3, 5), 16) / 255,
      parseInt(hex.slice(5, 7), 16) / 255,
      a,
    ];
  }

  class VoxelRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl', { antialias: false, alpha: false });
      if (!this.gl) throw new Error('WebGL desteklenmiyor.');
      const gl = this.gl;

      this.voxelProg = makeProgram(gl, VOXEL_VS, VOXEL_FS);
      this.colorProg = makeProgram(gl, COLOR_VS, COLOR_FS);

      this.vLoc = {
        aPos: gl.getAttribLocation(this.voxelProg, 'aPos'),
        aUv: gl.getAttribLocation(this.voxelProg, 'aUv'),
        aShade: gl.getAttribLocation(this.voxelProg, 'aShade'),
        aGlow: gl.getAttribLocation(this.voxelProg, 'aGlow'),
        uVP: gl.getUniformLocation(this.voxelProg, 'uVP'),
        uTex: gl.getUniformLocation(this.voxelProg, 'uTex'),
        uFogColor: gl.getUniformLocation(this.voxelProg, 'uFogColor'),
        uFogStart: gl.getUniformLocation(this.voxelProg, 'uFogStart'),
        uFogEnd: gl.getUniformLocation(this.voxelProg, 'uFogEnd'),
        uSun: gl.getUniformLocation(this.voxelProg, 'uSun'),
        uLights: gl.getUniformLocation(this.voxelProg, 'uLights[0]'),
        uLightFlicker: gl.getUniformLocation(this.voxelProg, 'uLightFlicker'),
      };
      this.lightBuf = new Float32Array(16 * 3);
      for (let i = 0; i < 16; i++) this.lightBuf[i * 3 + 1] = -999;
      this.lightFlicker = 0;
      this.cLoc = {
        aPos: gl.getAttribLocation(this.colorProg, 'aPos'),
        uMVP: gl.getUniformLocation(this.colorProg, 'uMVP'),
        uColor: gl.getUniformLocation(this.colorProg, 'uColor'),
      };

      // Atlas yükle
      const atlas = MC.createAtlas();
      this.atlasTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      // Birim kutu ve çerçeve bufferları
      this.boxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuf);
      gl.bufferData(gl.ARRAY_BUFFER, UNIT_BOX, gl.STATIC_DRAW);

      this.wireBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.wireBuf);
      gl.bufferData(gl.ARRAY_BUFFER, WIRE_BOX, gl.STATIC_DRAW);

      this.heldBlockBuf = gl.createBuffer();
      this.heldBlockCacheId = null;
      // Gece yıldız koordinatları
      this.stars = [];
      for (let i = 0; i < 65; i++) {
        const a = i * 2.39996;
        const elev = 0.25 + ((i * 7) % 100) / 145;
        this.stars.push({
          dx: Math.cos(a) * Math.cos(elev) * 95,
          dy: Math.sin(elev) * 95,
          dz: Math.sin(a) * Math.cos(elev) * 95,
          s: 0.45 + (i % 3) * 0.22,
        });
      }

      this.chunks = new Map();
      this.chunkSize = 16;

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, w, h);
    }

    clearChunks() {
      const gl = this.gl;
      for (const ch of this.chunks.values()) {
        if (ch.opaqueBuf) gl.deleteBuffer(ch.opaqueBuf);
        if (ch.transBuf) gl.deleteBuffer(ch.transBuf);
      }
      this.chunks.clear();
    }

    uploadChunk(world, cx, cz) {
      const gl = this.gl;
      const key = `${cx},${cz}`;
      const old = this.chunks.get(key);
      if (old) {
        if (old.opaqueBuf) gl.deleteBuffer(old.opaqueBuf);
        if (old.transBuf) gl.deleteBuffer(old.transBuf);
      }
      const m = MC.buildChunkMesh(world, cx, cz, this.chunkSize);
      let opaqueBuf = null, transBuf = null;
      if (m.opaque.length) {
        opaqueBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, opaqueBuf);
        gl.bufferData(gl.ARRAY_BUFFER, m.opaque, gl.STATIC_DRAW);
      }
      if (m.trans.length) {
        transBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, transBuf);
        gl.bufferData(gl.ARRAY_BUFFER, m.trans, gl.STATIC_DRAW);
      }
      this.chunks.set(key, {
        opaqueBuf,
        opaqueCount: m.opaque.length / 7,
        transBuf,
        transCount: m.trans.length / 7,
      });
    }

    rebuildAllChunks(world) {
      this.rebuildInitialChunks(world, world.spawn?.x || 0, world.spawn?.z || 0, 4);
    }

    rebuildInitialChunks(world, centerX, centerZ, radius) {
      this.clearChunks();
      const cs = this.chunkSize;
      const ccx = Math.floor(centerX / cs);
      const ccz = Math.floor(centerZ / cs);
      const r = radius || 3;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          this.uploadChunk(world, ccx + dx, ccz + dz);
        }
      }
    }

    ensureChunksAround(world, centerX, centerZ, radius, budget) {
      const cs = this.chunkSize;
      const ccx = Math.floor(centerX / cs);
      const ccz = Math.floor(centerZ / cs);
      const r = radius || 4;
      const maxBuild = budget || 2;
      const missing = [];
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = ccx + dx, cz = ccz + dz;
          if (!this.chunks.has(`${cx},${cz}`)) {
            missing.push({ cx, cz, d2: dx * dx + dz * dz });
          }
        }
      }
      if (missing.length) {
        missing.sort((a, b) => a.d2 - b.d2);
        for (let i = 0; i < Math.min(maxBuild, missing.length); i++) {
          this.uploadChunk(world, missing[i].cx, missing[i].cz);
        }
      }
      // Uzak chunkları GPU ve RAM'den temizle (sıfır bellek sızıntısı)
      const gl = this.gl;
      const dropR = r + 2;
      for (const [key, ch] of this.chunks.entries()) {
        const [cx, cz] = key.split(',').map(Number);
        if (Math.abs(cx - ccx) > dropR || Math.abs(cz - ccz) > dropR) {
          if (ch.opaqueBuf) gl.deleteBuffer(ch.opaqueBuf);
          if (ch.transBuf) gl.deleteBuffer(ch.transBuf);
          this.chunks.delete(key);
        }
      }
      if (world.unloadFarChunks) world.unloadFarChunks(centerX, centerZ, r + 3);
    }

    rebuildChunkAt(world, x, z) {
      const cs = this.chunkSize;
      const cx = Math.floor(x / cs);
      const cz = Math.floor(z / cs);
      this.uploadChunk(world, cx, cz);
      const lx = ((x % cs) + cs) % cs;
      const lz = ((z % cs) + cs) % cs;
      if (lx === 0) this.uploadChunk(world, cx - 1, cz);
      if (lx === cs - 1) this.uploadChunk(world, cx + 1, cz);
      if (lz === 0) this.uploadChunk(world, cx, cz - 1);
      if (lz === cs - 1) this.uploadChunk(world, cx, cz + 1);
    }

    beginFrame(eyeX, eyeY, eyeZ, yaw, pitch, skyRgb, sunLight, fogStart, fogEnd, fovDeg) {
      const gl = this.gl;
      this.resize();
      gl.clearColor(skyRgb[0], skyRgb[1], skyRgb[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = this.canvas.width / Math.max(1, this.canvas.height);
      const proj = mat4Perspective(((fovDeg || 72) * Math.PI) / 180, aspect, 0.1, 200);
      const view = mat4View(eyeX, eyeY, eyeZ, yaw, pitch);
      this.vp = mat4Multiply(proj, view);
      this.proj = proj;
      this.skyRgb = skyRgb;
      this.sunLight = sunLight;
      this.fogStart = fogStart;
      this.fogEnd = fogEnd;
    }

    // 1. Şahıs Steve eli + GERÇEK DOKULU 3D blok / balta / kılıç sallama animasyonu!
    drawFirstPersonHand(skin, heldItemId, bobPhase, swingAmount) {
      const gl = this.gl;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const oldVP = this.vp;
      this.vp = this.proj;

      const bobX = Math.cos(bobPhase) * 0.025;
      const bobY = Math.abs(Math.sin(bobPhase)) * 0.03;
      const sw = Math.sin(swingAmount * Math.PI);
      const c = MC.getSkinColors(skin);

      if (heldItemId && MC.getDef) {
        const def = MC.getDef(heldItemId);
        if (def && def.isBlock) {
          this._drawTexturedHeldBlock(def.blockId, 0.52 + bobX - sw * 0.24, -0.44 - bobY + sw * 0.14, -0.94 + sw * 0.16, -0.52 + sw * 0.65, 0.18 - sw * 0.72);
        } else if (def) {
          this.drawBoxTilted(0.52 + bobX - sw * 0.28, -0.34 - bobY + sw * 0.18, -0.88 + sw * 0.15, 0, -0.1, 0, 0.07, 0.44, 0.07, -0.3, -0.55 - sw * 0.9, '#7d5228');
          this.drawBoxTilted(0.52 + bobX - sw * 0.28, -0.18 - bobY + sw * 0.18, -0.98 + sw * 0.15, 0, 0.08, 0, def.icon === 'axe' ? 0.26 : 0.16, def.icon === 'sword' ? 0.34 : 0.16, 0.08, -0.3, -0.55 - sw * 0.9, def.color || '#ccc');
        }
      } else {
        this.drawBoxTilted(0.55 + bobX - sw * 0.22, -0.48 - bobY + sw * 0.15, -0.88, 0, 0, 0, 0.22, 0.52, 0.22, -0.35, 0.45 - sw * 0.95, c.arm);
        this.drawBoxTilted(0.58 + bobX - sw * 0.22, -0.66 - bobY + sw * 0.15, -0.78, 0, 0, 0, 0.24, 0.2, 0.24, -0.35, 0.45 - sw * 0.95, c.sleeve);
      }

      this.vp = oldVP;
    }

    _drawTexturedHeldBlock(blockId, tx, ty, tz, rotY, rotX) {
      const gl = this.gl;
      if (this.heldBlockCacheId !== blockId) {
        this.heldBlockCacheId = blockId;
        const atlas = MC.TEXTURE_ATLAS_INFO;
        const du = 1 / atlas.cols, dv = 1 / atlas.rows;
        const eu = du * 0.015, ev = dv * 0.015;
        const uv = (tile) => {
          const x = tile % atlas.cols, y = Math.floor(tile / atlas.cols);
          return [x * du + eu, y * dv + ev, (x + 1) * du - eu, (y + 1) * dv - ev];
        };
        const tTop = uv(MC.getFaceTile(blockId, 'top'));
        const tFront = uv(MC.getFaceTile(blockId, 'front'));
        const tSide = uv(MC.getFaceTile(blockId, 'side'));
        const s = 0.19;
        const v = [];
        const q = (p0, p1, p2, p3, t, sh) => {
          v.push(
            p0[0], p0[1], p0[2], t[0], t[3], sh, 1,
            p1[0], p1[1], p1[2], t[2], t[3], sh, 1,
            p2[0], p2[1], p2[2], t[2], t[1], sh, 1,
            p0[0], p0[1], p0[2], t[0], t[3], sh, 1,
            p2[0], p2[1], p2[2], t[2], t[1], sh, 1,
            p3[0], p3[1], p3[2], t[0], t[1], sh, 1
          );
        };
        // Üst, Ön (+Z), Sol (-X), Sağ (+X)
        q([-s, s, s], [s, s, s], [s, s, -s], [-s, s, -s], tTop, 1.0);
        q([-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s], tFront, 0.88);
        q([-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s], tSide, 0.72);
        q([s, -s, s], [s, -s, -s], [s, s, -s], [s, s, s], tSide, 0.82);
        q([s, -s, -s], [-s, -s, -s], [-s, s, -s], [s, s, -s], tSide, 0.78);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.heldBlockBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
      }
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      const model = new Float32Array([
        cy, 0, -sy, 0,
        sy * sx, cx, cy * sx, 0,
        sy * cx, -sx, cy * cx, 0,
        tx, ty, tz, 1,
      ]);
      const mvp = mat4Multiply(this.vp, model);
      gl.useProgram(this.voxelProg);
      gl.uniformMatrix4fv(this.vLoc.uVP, false, mvp);
      gl.uniform3f(this.vLoc.uFogColor, 0, 0, 0);
      gl.uniform1f(this.vLoc.uFogStart, 50);
      gl.uniform1f(this.vLoc.uFogEnd, 100);
      gl.uniform1f(this.vLoc.uSun, Math.max(0.55, this.sunLight));
      gl.uniform3fv(this.vLoc.uLights, this.lightBuf);
      gl.uniform1f(this.vLoc.uLightFlicker, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.uniform1i(this.vLoc.uTex, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.heldBlockBuf);
      const stride = 7 * 4;
      gl.enableVertexAttribArray(this.vLoc.aPos);
      gl.enableVertexAttribArray(this.vLoc.aUv);
      gl.enableVertexAttribArray(this.vLoc.aShade);
      gl.enableVertexAttribArray(this.vLoc.aGlow);
      gl.vertexAttribPointer(this.vLoc.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.vertexAttribPointer(this.vLoc.aUv, 2, gl.FLOAT, false, stride, 3 * 4);
      gl.vertexAttribPointer(this.vLoc.aShade, 1, gl.FLOAT, false, stride, 5 * 4);
      gl.vertexAttribPointer(this.vLoc.aGlow, 1, gl.FLOAT, false, stride, 6 * 4);
      gl.drawArrays(gl.TRIANGLES, 0, 30);
      gl.disableVertexAttribArray(this.vLoc.aPos);
      gl.disableVertexAttribArray(this.vLoc.aUv);
      gl.disableVertexAttribArray(this.vLoc.aShade);
      gl.disableVertexAttribArray(this.vLoc.aGlow);
    }

    drawStars(eyeX, eyeY, eyeZ, nightFactor) {
      if (nightFactor <= 0.05) return;
      for (const st of this.stars) {
        this.drawBox(eyeX + st.dx, eyeY + st.dy, eyeZ + st.dz, st.s, st.s, st.s, 0, '#ffffff', nightFactor);
      }
    }

    drawBreakOverlay(x, y, z, progress) {
      if (progress <= 0.05) return;
      const a = Math.min(0.62, progress * 0.65);
      this.drawBox(x + 0.5, y + 0.5, z + 0.5, 1.015, 1.015, 1.015, 0, '#111111', a);
    }

    drawClouds(centerX, centerZ, time, sunLight) {
      const gx = Math.floor(centerX / 24) * 24;
      const gz = Math.floor(centerZ / 24) * 24;
      const shade = Math.max(0.35, sunLight);
      const col = '#' + [245, 248, 252].map((v) => Math.round(v * shade).toString(16).padStart(2, '0')).join('');
      const drift = (time * 1.4) % 24;
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -4; dx <= 4; dx++) {
          const h = Math.sin((gx / 24 + dx) * 12.9898 + (gz / 24 + dz) * 78.233) * 43758.5453;
          if ((h - Math.floor(h)) > 0.45) continue;
          this.drawBox(gx + dx * 24 + drift, 43, gz + dz * 24, 14, 2.2, 9, 0, col, 0.88);
        }
      }
    }

    setLights(lightList, flicker) {
      this.lightFlicker = flicker || 0;
      for (let i = 0; i < 16; i++) {
        const l = lightList && lightList[i];
        if (l) {
          this.lightBuf[i * 3] = l.x;
          this.lightBuf[i * 3 + 1] = l.y;
          this.lightBuf[i * 3 + 2] = l.z;
        } else {
          this.lightBuf[i * 3] = 0;
          this.lightBuf[i * 3 + 1] = -999;
          this.lightBuf[i * 3 + 2] = 0;
        }
      }
    }

    drawChunks(pass) {
      const gl = this.gl;
      gl.useProgram(this.voxelProg);
      gl.uniformMatrix4fv(this.vLoc.uVP, false, this.vp);
      gl.uniform3f(this.vLoc.uFogColor, this.skyRgb[0], this.skyRgb[1], this.skyRgb[2]);
      gl.uniform1f(this.vLoc.uFogStart, this.fogStart);
      gl.uniform1f(this.vLoc.uFogEnd, this.fogEnd);
      gl.uniform1f(this.vLoc.uSun, this.sunLight);
      gl.uniform3fv(this.vLoc.uLights, this.lightBuf);
      gl.uniform1f(this.vLoc.uLightFlicker, this.lightFlicker);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.uniform1i(this.vLoc.uTex, 0);

      gl.enableVertexAttribArray(this.vLoc.aPos);
      gl.enableVertexAttribArray(this.vLoc.aUv);
      gl.enableVertexAttribArray(this.vLoc.aShade);
      gl.enableVertexAttribArray(this.vLoc.aGlow);

      const stride = 7 * 4;
      if (pass === 'trans') gl.disable(gl.CULL_FACE);
      else gl.enable(gl.CULL_FACE);

      for (const ch of this.chunks.values()) {
        const buf = pass === 'trans' ? ch.transBuf : ch.opaqueBuf;
        const cnt = pass === 'trans' ? ch.transCount : ch.opaqueCount;
        if (!buf || !cnt) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.vertexAttribPointer(this.vLoc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.vertexAttribPointer(this.vLoc.aUv, 2, gl.FLOAT, false, stride, 3 * 4);
        gl.vertexAttribPointer(this.vLoc.aShade, 1, gl.FLOAT, false, stride, 5 * 4);
        gl.vertexAttribPointer(this.vLoc.aGlow, 1, gl.FLOAT, false, stride, 6 * 4);
        gl.drawArrays(gl.TRIANGLES, 0, cnt);
      }

      gl.disableVertexAttribArray(this.vLoc.aPos);
      gl.disableVertexAttribArray(this.vLoc.aUv);
      gl.disableVertexAttribArray(this.vLoc.aShade);
      gl.disableVertexAttribArray(this.vLoc.aGlow);
      gl.enable(gl.CULL_FACE);
    }

    drawBox(cx, cy, cz, sx, sy, sz, rotY, colorHex, alpha = 1) {
      const gl = this.gl;
      const c = Math.cos(rotY || 0), s = Math.sin(rotY || 0);
      const model = new Float32Array([
        sx * c, 0, -sx * s, 0,
        0, sy, 0, 0,
        sz * s, 0, sz * c, 0,
        cx, cy, cz, 1,
      ]);
      const mvp = mat4Multiply(this.vp, model);
      gl.useProgram(this.colorProg);
      gl.uniformMatrix4fv(this.cLoc.uMVP, false, mvp);
      const col = hexToVec4(colorHex, alpha);
      gl.uniform4f(this.cLoc.uColor, col[0], col[1], col[2], col[3]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuf);
      gl.enableVertexAttribArray(this.cLoc.aPos);
      gl.vertexAttribPointer(this.cLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
      gl.disableVertexAttribArray(this.cLoc.aPos);
    }

    drawBoxTilted(px, py, pz, offX, offY, offZ, sx, sy, sz, rotY, rotX, colorHex, alpha = 1) {
      // Kolu/bacağı omuz/kalça ekleminden döndürmek için yardımcı
      const cy = Math.cos(rotY), syr = Math.sin(rotY);
      const cx = Math.cos(rotX), sxr = Math.sin(rotX);
      // Yerel pozisyon ofseti önce rotX sonra rotY
      const ly = offY * cx - offZ * sxr;
      const lz = offY * sxr + offZ * cx;
      const wx = px + offX * cy + lz * syr;
      const wy = py + ly;
      const wz = pz - offX * syr + lz * cy;

      const m = new Float32Array([
        cy * sx, 0, -syr * sx, 0,
        syr * sxr * sy, cx * sy, cy * sxr * sy, 0,
        syr * cx * sz, -sxr * sz, cy * cx * sz, 0,
        wx, wy, wz, 1,
      ]);
      const gl = this.gl;
      const mvp = mat4Multiply(this.vp, m);
      gl.useProgram(this.colorProg);
      gl.uniformMatrix4fv(this.cLoc.uMVP, false, mvp);
      const col = hexToVec4(colorHex, alpha);
      gl.uniform4f(this.cLoc.uColor, col[0], col[1], col[2], col[3]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuf);
      gl.enableVertexAttribArray(this.cLoc.aPos);
      gl.vertexAttribPointer(this.cLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
      gl.disableVertexAttribArray(this.cLoc.aPos);
    }

    drawSelectionWire(x, y, z) {
      const gl = this.gl;
      const model = new Float32Array([
        1.01, 0, 0, 0,
        0, 1.01, 0, 0,
        0, 0, 1.01, 0,
        x - 0.005, y - 0.005, z - 0.005, 1,
      ]);
      const mvp = mat4Multiply(this.vp, model);
      gl.useProgram(this.colorProg);
      gl.uniformMatrix4fv(this.cLoc.uMVP, false, mvp);
      gl.uniform4f(this.cLoc.uColor, 0.05, 0.05, 0.05, 0.85);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.wireBuf);
      gl.enableVertexAttribArray(this.cLoc.aPos);
      gl.vertexAttribPointer(this.cLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);
      gl.disableVertexAttribArray(this.cLoc.aPos);
    }
  }

  MC.VoxelRenderer = VoxelRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
