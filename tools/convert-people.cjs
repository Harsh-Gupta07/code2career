// One-off: Microsoft Rocketbox FBX (MIT licence) -> compact binary the site loads.
// Needs the dev server running. node tools/convert-people.cjs <out> name=path.fbx ...
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [, , out, ...jobs] = process.argv;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log(e.message));
  await page.goto('http://localhost:5199/favicon.svg');
  for (const job of jobs) {
    const [name, path] = job.split('=');
    const res = await page.evaluate(async (b64) => {
      const { FBXLoader } = await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js');
      const { mergeVertices } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js');
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const root = new FBXLoader().parse(bytes.buffer, '');
      root.updateMatrixWorld(true);
      let mesh;
      root.traverse((o) => o.isSkinnedMesh && (mesh = o));
      const bones = mesh.skeleton.bones;
      // Face, eye and jaw bones fold into the head; everything else is kept
      const keep = (n) => /^Bip01_(Pelvis|Spine\d?|Neck|Head|[LR]_(Thigh|Calf|Foot|Toe0|Clavicle|UpperArm|Forearm|Hand|Finger\d\d?))$/.test(n);
      const owner = bones.map((b) => { let x = b; while (x && !keep(x.name)) x = x.parent && x.parent.isBone ? x.parent : null; return x ? x.name : 'Bip01_Pelvis'; });
      const names = [...new Set(owner)];
      const at = names.map((n) => { const e = bones.find((b) => b.name === n)?.matrixWorld.elements ?? root.getObjectByName(n).matrixWorld.elements; return [e[12] / 100, e[13] / 100, e[14] / 100]; });
      let g = mesh.geometry.clone();
      g.deleteAttribute('uv1');
      g.applyMatrix4(mesh.matrixWorld);
      const order = mesh.material.map((m) => m.name.replace(/^.*_/, ''));
      const groups = g.groups;
      g.clearGroups();
      g = mergeVertices(g, 1e-4);
      const idx = [], ranges = [];
      for (const part of ['body', 'head', 'opacity']) {
        const start = idx.length;
        for (const r of groups) if (order[r.materialIndex] === part) for (let i = r.start; i < r.start + r.count; i++) idx.push(g.index.getX(i));
        if (idx.length > start) ranges.push([part, start, idx.length - start]);
      }
      const n = g.attributes.position.count;
      const pos = new Int16Array(n * 3), nor = new Int8Array(n * 4), uv = new Int16Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
      const get = ['getX', 'getY', 'getZ', 'getW'];
      let hi = 0;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] = Math.round(P[get[k]](i) * 10); nor[i * 4 + k] = Math.round(N[get[k]](i) * 127); }
        hi = Math.max(hi, P.getY(i));
        uv[i * 2] = Math.round(U.getX(i) * 8192); uv[i * 2 + 1] = Math.round(U.getY(i) * 8192);
        const acc = new Map();
        for (let k = 0; k < 4; k++) { const w = W[get[k]](i); if (w > 0) { const j = names.indexOf(owner[I[get[k]](i)]); acc.set(j, (acc.get(j) || 0) + w); } }
        const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4);
        const sum = top.reduce((s, t) => s + t[1], 0) || 1;
        let left = 255;
        top.forEach(([j, w], k) => { si[i * 4 + k] = j; const q = Math.min(left, Math.round((w / sum) * 255)); sw[i * 4 + k] = q; left -= q; });
        sw[i * 4] += left;
      }
      const index = new Uint16Array(idx);
      const marks = {};
      for (const m of ['LEye', 'REye', 'MUpperLip']) { const b = root.getObjectByName('Bip01_' + m); if (b) { const e = b.matrixWorld.elements; marks[m] = [e[12], e[13], e[14]].map((v) => +(v / 100).toFixed(4)); } }
      const head = JSON.stringify({ marks, verts: n, index: index.length, ranges, bones: names.map((b, i) => [b.replace('Bip01_', ''), ...at[i].map((v) => +v.toFixed(4))]), height: hi / 100 });
      const hb = new TextEncoder().encode(head.padEnd(Math.ceil(head.length / 4) * 4 , ' '));
      const chunks = [new Uint8Array(new Uint32Array([hb.length]).buffer), hb, pos, nor, uv, si, sw, index].map((a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
      const pad = chunks.map((c) => (4 - (c.length % 4)) % 4);
      const all = new Uint8Array(chunks.reduce((s, c, i) => s + c.length + pad[i], 0));
      let o = 0;
      chunks.forEach((c, i) => { all.set(c, o); o += c.length + pad[i]; });
      let s = '';
      for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768));
      return { b64: btoa(s), info: [n, index.length / 3, names.length, ranges.map((r) => r[0]), hi / 100] };
    }, fs.readFileSync(path).toString('base64'));
    fs.writeFileSync(`${out}/${name}.bin`, Buffer.from(res.b64, 'base64'));
    console.log(name, JSON.stringify(res.info), (res.b64.length * 0.75) / 1024 | 0, 'KB');
  }
  await browser.close();
})();
