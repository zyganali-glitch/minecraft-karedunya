/* =====================================================================
 * MİNECRAFT — Hızlı Voxel Chunk Mesh Oluşturucu (mesh.js)
 * Face culling (görünmeyen iç yüzleri atar), yönlü gölgeleme,
 * opak / şeffaf / çapraz (meşale, çiçek, buğday) katmanları destekler.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const FACES = [
    // +Y (üst)
    { dir: [0, 1, 0], name: 'top', shade: 1.0, verts: [[0,1,1,0,1],[1,1,1,1,1],[1,1,0,1,0],[0,1,0,0,0]] },
    // -Y (alt)
    { dir: [0, -1, 0], name: 'bottom', shade: 0.55, verts: [[0,0,0,0,1],[1,0,0,1,1],[1,0,1,1,0],[0,0,1,0,0]] },
    // +Z (ön)
    { dir: [0, 0, 1], name: 'front', shade: 0.86, verts: [[0,0,1,0,1],[1,0,1,1,1],[1,1,1,1,0],[0,1,1,0,0]] },
    // -Z (arka)
    { dir: [0, 0, -1], name: 'side', shade: 0.78, verts: [[1,0,0,0,1],[0,0,0,1,1],[0,1,0,1,0],[1,1,0,0,0]] },
    // +X (sağ)
    { dir: [1, 0, 0], name: 'side', shade: 0.82, verts: [[1,0,1,0,1],[1,0,0,1,1],[1,1,0,1,0],[1,1,1,0,0]] },
    // -X (sol)
    { dir: [-1, 0, 0], name: 'side', shade: 0.72, verts: [[0,0,0,0,1],[0,0,1,1,1],[0,1,1,1,0],[0,1,0,0,0]] },
  ];

  function pushQuad(arr, v0, v1, v2, v3, u0, v0t, u1, v1t, shade, glow) {
    // iki üçgen: 0,1,2 ve 0,2,3
    // vertex format: x,y,z, u,v, shade, glow (7 floats)
    const s = shade;
    const g = glow || 0;
    arr.push(
      v0[0], v0[1], v0[2], u0, v1t, s, g,
      v1[0], v1[1], v1[2], u1, v1t, s, g,
      v2[0], v2[1], v2[2], u1, v0t, s, g,

      v0[0], v0[1], v0[2], u0, v1t, s, g,
      v2[0], v2[1], v2[2], u1, v0t, s, g,
      v3[0], v3[1], v3[2], u0, v0t, s, g
    );
  }

  function buildChunkMesh(world, cx, cz, chunkSize) {
    const B = MC.B;
    const defs = MC.BLOCK_DEFS;
    const atlas = MC.TEXTURE_ATLAS_INFO;
    const cols = atlas.cols;
    const rows = atlas.rows;
    const du = 1 / cols;
    const dv = 1 / rows;
    const epsU = du * 0.015;
    const epsV = dv * 0.015;

    const opaque = [];
    const trans = [];

    const x0 = cx * chunkSize;
    const z0 = cz * chunkSize;
    const x1 = x0 + chunkSize;
    const z1 = z0 + chunkSize;

    const tileUV = (tileId) => {
      const tx = tileId % cols;
      const ty = Math.floor(tileId / cols);
      return [tx * du + epsU, ty * dv + epsV, (tx + 1) * du - epsU, (ty + 1) * dv - epsV];
    };

    for (let y = 0; y < world.sy; y++) {
      for (let z = z0; z < z1; z++) {
        for (let x = x0; x < x1; x++) {
          const id = world.get(x, y, z);
          if (id === B.AIR) continue;
          const def = defs[id];
          if (!def) continue;
          const glow = def.light ? 1.0 : 0.0;

          if (def.cross) {
            const tile = MC.getFaceTile(id, 'front');
            const [u0, v0t, u1, v1t] = tileUV(tile);
            // İki çapraz düzlem (meşale, buğday, çiçek)
            const s = 0.96;
            const pad = id === B.TORCH ? 0.15 : 0.05;
            const h = id === B.TORCH ? 0.72 : 0.85;
            pushQuad(trans, [x + pad, y, z + pad], [x + 1 - pad, y, z + 1 - pad], [x + 1 - pad, y + h, z + 1 - pad], [x + pad, y + h, z + pad], u0, v0t, u1, v1t, s, glow);
            pushQuad(trans, [x + 1 - pad, y, z + 1 - pad], [x + pad, y, z + pad], [x + pad, y + h, z + pad], [x + 1 - pad, y + h, z + 1 - pad], u0, v0t, u1, v1t, s, glow);
            pushQuad(trans, [x + 1 - pad, y, z + pad], [x + pad, y, z + 1 - pad], [x + pad, y + h, z + 1 - pad], [x + 1 - pad, y + h, z + pad], u0, v0t, u1, v1t, s, glow);
            pushQuad(trans, [x + pad, y, z + 1 - pad], [x + 1 - pad, y, z + pad], [x + 1 - pad, y + h, z + pad], [x + pad, y + h, z + 1 - pad], u0, v0t, u1, v1t, s, glow);
            continue;
          }

          const target = def.transparent ? trans : opaque;
          const yTopOff = def.liquid ? -0.14 : def.halfHeight ? -0.45 : 0;

          for (let f = 0; f < 6; f++) {
            const face = FACES[f];
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];
            const nId = world.get(nx, ny, nz);
            const nDef = defs[nId];

            if (!def.transparent) {
              if (nDef && !nDef.transparent) continue;
            } else {
              // Aynı sıvı/cam komşularının iç yüzeylerini gizle
              if (nId === id) continue;
              if (def.liquid && nDef && !nDef.transparent) continue;
            }

            const tile = MC.getFaceTile(id, face.name);
            const [u0, v0t, u1, v1t] = tileUV(tile);
            const v0 = face.verts[0];
            const v1 = face.verts[1];
            const v2 = face.verts[2];
            const v3 = face.verts[3];

            // Basit tepe noktası AO (yumuşak köşe gölgesi)
            let sh = face.shade;
            if (!def.transparent && face.name === 'top') {
              const oc =
                (MC.isSolid(world.get(x + 1, y + 1, z)) ? 0.06 : 0) +
                (MC.isSolid(world.get(x - 1, y + 1, z)) ? 0.06 : 0) +
                (MC.isSolid(world.get(x, y + 1, z + 1)) ? 0.06 : 0) +
                (MC.isSolid(world.get(x, y + 1, z - 1)) ? 0.06 : 0);
              sh -= Math.min(0.2, oc);
            }

            pushQuad(
              target,
              [x + v0[0], y + v0[1] + (v0[1] ? yTopOff : 0), z + v0[2]],
              [x + v1[0], y + v1[1] + (v1[1] ? yTopOff : 0), z + v1[2]],
              [x + v2[0], y + v2[1] + (v2[1] ? yTopOff : 0), z + v2[2]],
              [x + v3[0], y + v3[1] + (v3[1] ? yTopOff : 0), z + v3[2]],
              u0, v0t, u1, v1t, sh, glow
            );
          }
        }
      }
    }

    return {
      opaque: new Float32Array(opaque),
      trans: new Float32Array(trans),
    };
  }

  MC.buildChunkMesh = buildChunkMesh;
})(typeof window !== 'undefined' ? window : globalThis);
