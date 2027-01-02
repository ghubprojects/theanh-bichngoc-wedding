  // Các hình cử động được. Mọi số đo theo tỉ lệ ảnh, gốc ở góc trên bên trái.
// dai: [gốc x, gốc y, ngọn x, ngọn y, bề rộng, lệch ngang, lệch dọc, nhịp]. Ngọn lay nhiều nhất, gốc đứng yên.
// chan: như dai nhưng chỉ lay khi đang đi, dùng cho chân ngựa.
// buoc: mỗi người một [độ cao hông, tâm x, bước khép lại còn bao nhiêu, nửa bề ngang của đôi chân], tối đa hai người.
// nhip: số bước mỗi giây. co: cỡ ảnh gốc. Khách thay ảnh khác thì cỡ lệch và ảnh được giữ nguyên.
const ROI = {
  "doi-tre": { co:[680, 1324], fps:30, dai:[[.2, .42, .3, .56, .13, .007, .004, 1.5], [.17, .5, .05, .86, .11, .010, .004, 1.3], [.8, .4, .66, .55, .12, .006, .003, 1.4], [.9, .5, .95, .84, .07, .010, .003, 1.2]] },
  "lang-que": { co:[1440, 964], fps:20, dai:[[.898, .5, .912, .02, .1, .006, .002, .9], [.842, .55, .836, .16, .075, .006, .002, 1.1]] },
  "sen-trai": { co:[597, 488], fps:30, dai:[[.09, .6, .13, 0, .11, .016, .006, 1.1], [.62, .66, .75, .28, .1, .014, .005, 1.3], [.35, .5, .3, .14, .16, .008, .004, .9]] },
  "sen-phai": { co:[489, 466], fps:30, dai:[[.9, .55, .83, 0, .1, .016, .006, 1.2], [.42, .6, .28, .25, .1, .014, .005, 1], [.62, .5, .62, .17, .18, .008, .004, .9]] },
  "nha-trai": { co:[748, 684], fps:20, dai:[[.115, .5, .13, 0, .16, .010, .003, 1]] },
  "nha-gai": { co:[688, 649], fps:20, dai:[[.87, .42, .87, 0, .16, .010, .003, 1.1], [.86, .8, .93, .3, .12, .006, .003, 1.4]] },
  "kieu-hoa": { co:[1064, 593], nhip:1.75, lac:.3, buoc:[[.8, .1, .34, .115], [.8, .885, .34, .115]],
    dai:[[.327, .34, .327, .68, .017, .008, 0, 3.1], [.354, .32, .354, .75, .012, .008, 0, 2.7], [.6, .32, .6, .75, .012, .008, 0, 2.9], [.631, .34, .631, .68, .017, .008, 0, 3.3]] },
  "ruoc-long": { co:[243, 627], nhip:1.7, buoc:[[.86, .36, .34, 1]], dai:[[.5, .1, .1, .24, .35, .012, .008, 3]] },
  "ruoc-trap": { co:[231, 453], nhip:1.75, buoc:[[.78, .47, .5, 1]], dai:[[.52, .5, .12, .8, .13, .016, .01, 3.4]] },
  "ruoc-cau": { co:[213, 445], nhip:1.8, buoc:[[.8, .42, .36, 1]] },
  "ruoc-banh": { co:[218, 446], nhip:1.75, buoc:[[.78, .47, .5, 1]], dai:[[.52, .5, .12, .8, .13, .016, .01, 3.1]] },
  "ruoc-ken": { co:[218, 444], nhip:1.8, buoc:[[.8, .4, .36, 1]] },
  "ruoc-trong": { co:[196, 443], nhip:1.8, buoc:[[.8, .42, .36, 1]] },
  "vong": { co:[724, 676], nhip:1.7, lac:.3, buoc:[[.82, .16, .34, .165], [.82, .845, .34, .16]], dai:[[.53, .42, .53, .84, .19, .009, .002, 1.5]] },
  "ngua": { co:[574, 675], nhip:1.7, lac:.5, dai:[[.2, .45, .03, .8, .13, .022, .008, 1.7], [.93, .7, .86, .9, .09, .012, .006, 2.1]],
    chan:[[.2, .68, .15, 1, .11, .035, .004, 5.4], [.32, .7, .42, .95, .09, .035, .004, 5.4], [.72, .68, .73, 1, .1, .035, .004, 5.4]] },
  "an-co": { co:[1228, 822], fps:30, dai:[[.095, .14, .095, .43, .06, .006, 0, 1.3], [.893, .14, .893, .43, .06, .006, 0, 1.1]] },
};

// Mã shader dùng chung: buoc() khép mở đôi chân, lay() cho phần vải, tua, lá đung đưa. Trả về chỗ cần lấy màu trên tranh.
const UON = `
  uniform vec4 root[6], sway[6], stride[2];
  uniform float clock, ratio;
  bool buoc(inout vec2 p) {
    for (int i = 0; i < 2; i++) {
      float from = p.x - stride[i].y;
      if (p.y < stride[i].x || abs(from) > stride[i].w) continue;
      from /= mix(1., stride[i].z, (p.y - stride[i].x) / (1. - stride[i].x));
      p.x = stride[i].y + from;
      return abs(from) > stride[i].w;                       // khép chân thì phần trống bên cạnh vẫn trống, không kéo hình kế bên vào
    }
    return false;
  }
  vec2 lay(vec2 p) {
    vec2 moved = p;
    for (int i = 0; i < 6; i++) {
      if (sway[i].x == 0.) continue;
      vec2 size = vec2(1., ratio), axis = (root[i].zw - root[i].xy) * size, from = (p - root[i].xy) * size;
      float reach = length(axis), along = dot(from, axis) / (reach * reach), off = abs(from.x * axis.y - from.y * axis.x) / reach;
      float weight = smoothstep(0., 1., along) * (1. - smoothstep(sway[i].x * .55, sway[i].x, off));
      moved -= sway[i].yz * weight * (sin(clock * sway[i].w - along * 2.6 + float(i) * 1.9) + .3 * sin(clock * sway[i].w * .43 + float(i)));
    }
    return moved;
  }`;

// Dựng chương trình WebGL2. Trả về null nếu máy không dịch được.
function dungShader(gl, vertex, fragment, names) {
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, "#version 300 es\nprecision highp float;\n" + code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  return { program, at:Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])) };
}

// Đẩy dáng của một hình trong bảng ROI vào shader. walk: 0 đứng yên, 1 đang bước. Trả về độ khép chân của người đi trước.
function taoDang(gl, at, move, walk, beat) {
  const root = new Float32Array(24), sway = new Float32Array(24), legs = new Float32Array([2, 0, 1, 0, 2, 0, 1, 0]);   // hông thấp hơn cả ảnh: không ai bước
  [...move.dai || [], ...(move.chan || []).map(s => [...s.slice(0, 5), s[5] * walk, s[6] * walk, s[7]])]
    .forEach((s, i) => { root.set(s.slice(0, 4), i * 4); sway.set(s.slice(4), i * 4); });
  const close = move.nhip ? (.5 - .5 * Math.cos(beat * 2)) * walk : 0;
  (move.buoc || []).forEach(([hip, middle, closed, half], i) => {
    const shut = i ? (.5 + .5 * Math.cos(beat * 2 + 1.2)) * walk : close;   // người khiêng sau bước lệch nhịp người trước
    legs.set([hip, middle, 1 - (1 - closed) * shut, half], i * 4);
  });
  gl.uniform4fv(at.root, root);
  gl.uniform4fv(at.sway, sway);
  gl.uniform4fv(at.stride, legs);
  return close;
}

// Rối giấy: tranh cắt giấy được uốn trong fragment shader. Tua kiệu, tay áo, tàu cau, đuôi ngựa đung đưa quanh chỗ đính,
// người đi rước thì khép mở đôi chân. Một canvas WebGL2 dùng chung, vẽ xong chép sang canvas 2D của từng ảnh.
(() => {
  if (document.querySelector('meta[name="vhc-editor-canvas"]') || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const LE = .06;                       // lề quanh ảnh để phần uốn không bị xén, khớp với .roi > canvas

  const stage = document.createElement("canvas");
  const gl = stage.getContext("webgl2", { premultipliedAlpha:true, antialias:false });
  if (!gl) return;
  const shader = dungShader(gl, `
    out vec2 at;
    void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); at = vec2(p.x, 1. - p.y) * ${(1 + 2 * LE).toFixed(3)} - ${LE.toFixed(3)}; gl_Position = vec4(p * 2. - 1., 0, 1); }`, UON + `
    in vec2 at;
    out vec4 color;
    uniform sampler2D art;
    void main() {
      vec2 p = at;
      bool empty = buoc(p);
      p = lay(p);
      color = empty || any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1))) ? vec4(0) : texture(art, p, -.7);
    }`, ["root", "sway", "stride", "clock", "ratio"]);
  if (!shader) return;
  const { program, at } = shader;
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const puppets = [];
  let lost = false, running = 0;
  stage.addEventListener("webglcontextlost", () => { lost = true; puppets.forEach(puppet => puppet.box.classList.remove("song")); });

  function prepare(puppet) {
    const { image } = puppet;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);   // báo lỗi nếu ảnh ngoài miền, khi đó giữ ảnh tĩnh
    puppet.texture = texture;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function draw(puppet, now) {
    const { image, canvas, pen, move, box } = puppet;
    const width = image.offsetWidth, height = image.offsetHeight, dense = Math.min(devicePixelRatio || 1, 2) * (1 + 2 * LE);
    if (!width) return;
    const w = Math.min(Math.round(width * dense), 1500), h = Math.round(w * height / width);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (stage.width < w || stage.height < h) { stage.width = Math.max(stage.width, w); stage.height = Math.max(stage.height, h); }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, puppet.texture);
    // Đang đi thì khép mở hết bước. Tới nơi thì đứng nhún nhẹ, chân mở như trong tranh.
    puppet.walk += ((puppet.going ? 1 : 0) - puppet.walk) * .07;
    const beat = move.nhip ? now * move.nhip * Math.PI + puppet.offset : 0;
    const close = taoDang(gl, at, move, puppet.walk, beat);
    if (move.nhip) {
      const bob = -close * 1.1 - (.5 + .5 * Math.sin(beat * .7)) * .4 * (1 - puppet.walk);
      canvas.style.transform = "translateY(" + bob.toFixed(2) + "%) rotate(" + (Math.sin(beat) * 1.1 * (move.lac || 1) * (.2 + .8 * puppet.walk)).toFixed(2) + "deg)";
    }
    gl.uniform1f(at.clock, now + puppet.offset);
    gl.uniform1f(at.ratio, height / width);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    pen.clearRect(0, 0, w, h);
    pen.drawImage(stage, 0, stage.height - h, w, h, 0, 0, w, h);
    if (!puppet.live) { puppet.live = true; box.classList.add("song"); }
  }

  function frame(ms) {
    running = 0;
    if (lost || document.hidden || covered()) return;
    let busy = false;
    for (const puppet of puppets) {
      if (!puppet.seen || !puppet.texture) continue;
      busy = true;
      if (ms - puppet.last < 1000 / (puppet.going || puppet.walk > .05 ? 40 : puppet.move.fps || 24) - 4) continue;   // đứng yên thì vẽ thưa hơn cho nhẹ máy
      puppet.last = ms;
      draw(puppet, ms / 1000);
    }
    if (busy) running = requestAnimationFrame(frame);
  }
  // Thiệp chưa mở thì cả bìa nằm khuất sau màn giấy đỏ
  const covered = () => document.querySelector(".sealed .opening:not(.unseal), .sealed .man-mo");
  const wake = () => { running ||= requestAnimationFrame(frame); };
  document.addEventListener("visibilitychange", wake);
  for (const name of ["vhc:mo-thiep", "vhc:man-tan"]) document.addEventListener(name, () => setTimeout(wake));

  const watcher = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const puppet = puppets.find(item => item.box === target);
      puppet.seen = isIntersecting;
      if (isIntersecting && !puppet.texture && !puppet.failed) {
        puppet.image.loading = "eager";
        puppet.image.decode().then(() => {
          const { naturalWidth:w, naturalHeight:h } = puppet.image;
          if (w !== puppet.move.co[0] || h !== puppet.move.co[1]) { puppet.failed = true; return; }
          prepare(puppet);
          wake();
        }).catch(() => { puppet.failed = true; });
      }
    }
    wake();
  }, { rootMargin:"30% 30%" });

  document.querySelectorAll("img[data-roi]").forEach((image, index) => {
    const move = ROI[image.dataset.roi];
    if (!move) return;
    // Ảnh nằm trong một khung vừa khít để canvas đè đúng chỗ.
    const box = document.createElement("div");
    box.className = image.className + " roi";
    image.className = "";
    image.replaceWith(box);
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    box.append(image, canvas);
    const puppet = { image, box, canvas, move, pen:canvas.getContext("2d"), offset:index * 1.37, last:0, walk:0 };
    puppets.push(puppet);
    watcher.observe(box);
    // Cả đoàn nằm trên một dải đang trôi vào: dải còn trôi thì mọi người còn bước.
    const march = move.nhip && box.closest(".doan,.vinh-quy");
    if (march) {
      march.addEventListener("transitionrun", event => { if (event.target === march) puppet.going = true; });
      for (const end of ["transitionend", "transitioncancel"]) march.addEventListener(end, event => { if (event.target === march) puppet.going = false; });
    }
  });
})();

// Màn mở thiệp: nhìn thẳng từ trên cao xuống chiếc nón lá đang xoay, đoàn rước kiệu hoa đi quanh vành nón, mây giấy đỏ rượu
// xếp lớp ở trước và sau. Khách chạm vào thì mây mở ra, nón nghiêng dần từ mặt tròn thành chiếc nón nhìn ngang, đậu trước mặt đôi trẻ.
// Mọi số đo tính bằng cqw (1% bề rộng thiệp), gốc ở góc trên bên trái. Trả về null nếu máy không vẽ được, khi đó còn ảnh tĩnh trong CSS.
const MUI = 96, CAO_NON = .982, NGHIENG = 13 * Math.PI / 180;   // số múi của nón 3D; chiều cao và góc nhìn đo từ non.webp để chuyển sang ảnh không lệch
// [tranh, góc trên vành (độ, 0 là đỉnh), cỡ]. Cỡ 1 là cùng một tỉ lệ cho cả đoàn.
const DOAN = [["ruoc-banh", 50, 1], ["ruoc-trong", 38.5, 1], ["ruoc-ken", 27.5, 1], ["kieu-hoa", 0, 1], ["ruoc-long", -27.5, 1], ["ruoc-trap", -38.5, 1], ["ruoc-cau", -49, 1]];
const CANH = [["nha-trai", 0, 1.5], ["nha-gai", 180, 1.5], ["nha-gai", 92, 1.15], ["nha-trai", 272, 1.15]];   // làng xóm chìm trong nền, xoay theo nón
const mix = (a, b, t) => a + (b - a) * t;
const clamp = t => Math.min(1, Math.max(0, t));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const nay = t => { t = clamp(t) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };   // bật dậy quá đà một chút rồi về

async function dungManMo(opening, hat, pair, still) {
  const canvas = document.createElement("canvas");
  canvas.className = "man-mo";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { premultipliedAlpha:true, antialias:true, preserveDrawingBuffer:Boolean(still) });
  if (!gl) return null;

  const CHIEU = `
    uniform mat3 turn;
    uniform vec4 ring;                                     // tâm x, tâm y, bán kính vành, góc
    uniform float persp, high;
    vec4 chieu(vec3 w, vec2 shift) {
      vec2 s = ring.xy + vec2(w.x, -w.y) / (1. - persp * w.z / ring.z) + shift;
      return vec4(s.x / 50. - 1., 1. - s.y * 2. / high, 0, 1);
    }`;
  // Giấy đỏ khoét lỗ, mép là vân mây. Mỗi lượt vẽ hai lớp, lớp 0 nằm trên.
  const sheet = dungShader(gl, `
    uniform float high;
    out vec2 at;
    void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); at = vec2(p.x, 1. - p.y) * vec2(100, high); gl_Position = vec4(p * 2. - 1., 0, 1); }`, `
    in vec2 at;
    out vec4 color;
    uniform vec4 hole[2], look[2], disc;                   // hole: tâm, nửa rộng, nửa cao. look: độ phóng, số vân, sáng tối, độ nổi của nét viền
    uniform sampler2D paper;
    vec3 mep(vec2 p, vec4 h, float count) {                // khoảng cách tới mép giấy, tới múi mây gần nhất, tới chân múi. Âm là trên mặt giấy
      vec2 q = p - h.xy, r = h.zw;
      float k = length(q / r), s = -k * (k - 1.) / max(length(q / (r * r)), .0001), lobe = 99.;
      if (s < -9. || s > 16.) return vec3(s, lobe, s);      // xa mép thì khỏi tính múi mây
      float part = 6.28318 / count, near = floor(atan(q.y / r.y, q.x / r.x) / part + .5);
      for (float j = -1.; j < 2.; j++) {
        float i = near + j, turn = i * part;
        vec2 way = vec2(cos(turn), sin(turn));
        lobe = min(lobe, length(q - way * r) - part * length(way.yx * r) * (mod(i, 2.) < .5 ? .74 : .5));
      }
      return vec3(min(s, lobe), lobe, s);
    }
    void main() {
      color = vec4(0);
      for (int i = 0; i < 2; i++) {
        if (color.a > .999) break;
        bool whole = look[i].x == 0.;                       // chưa khoét lỗ: cả tờ giấy liền
        vec2 p = whole ? at : (at - hole[i].xy) / look[i].x + hole[i].xy;
        vec3 m = whole ? vec3(-60) : mep(p, hole[i], look[i].y);
        float s = m.x, soft = .8 * fwidth(at.x) / max(look[i].x, .01), on = smoothstep(soft, -soft, s);
        vec2 slope = vec2(dFdx(s), -dFdy(s));
        float lit = dot(slope / max(length(slope), .0001), vec2(-.5, .86));
        vec3 red = texture(paper, p / 26.).rgb * look[i].z;
        float line = (smoothstep(.2, .06, abs(m.y + 1.6)) + .5 * smoothstep(.16, .04, abs(m.y + 2.8))) * smoothstep(-4.2, .6, m.z);   // nét vân tắt dần về chân múi
        red = mix(red, vec3(.93, .8, .7), line * look[i].w);
        red += vec3(.3, .13, .12) * exp(min(s, 0.) * 2.6) * (.55 - .75 * lit) * step(s, soft);          // cạnh giấy bắt sáng
        float under = i == 1 && disc.w > 0. ? disc.w * smoothstep(disc.z + 7., disc.z - 5., length(at - disc.xy - vec2(1.2, 2.6))) : 0.;
        vec4 layer = vec4(red * (1. - under), 1) * on;
        float gloom = on > .999 || s > 7. ? 0. : .5 * smoothstep(4.2, -.6, mep(p - vec2(.5, 1.5), hole[i], look[i].y).x) * (1. - on);
        layer += vec4(vec3(.2, .05, .04), 1) * gloom * (1. - layer.a);
        color += layer * (1. - color.a);
      }
    }`, ["high", "hole", "look", "disc", "paper"]);
  // Nón 3D: mặt nón nhìn từ trên xuống phủ lên hình chóp, câu thơ in quanh mặt nón như nón bài thơ xứ Huế.
  const cone = dungShader(gl, CHIEU + `
    out vec2 at;
    void main() {
      int corner = gl_VertexID % 3;
      float turned = 6.28318 * float(gl_VertexID / 3 + (corner == 2 ? 1 : 0)) / ${MUI}.;
      at = corner == 0 ? vec2(0) : vec2(sin(turned), cos(turned));
      gl_Position = chieu(turn * vec3(at.x, corner == 0 ? ${CAO_NON} : 0., at.y) * ring.z, vec2(0));
    }`, `
    in vec2 at;
    out vec4 color;
    uniform mat3 turn;
    uniform vec4 ring;
    uniform sampler2D art, verse;
    uniform vec3 look;                                     // độ in của câu thơ, độ đậm của khối sáng tối, độ trong
    vec2 xoay(vec2 p) { float c = cos(ring.w), s = sin(ring.w); return .5 + .497 * vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
    void main() {
      vec2 way = normalize(at + .00001), spot = xoay(at);
      vec3 seen = turn * normalize(vec3(way.x * ${CAO_NON}, 1, way.y * ${CAO_NON})), light = normalize(vec3(-.5, .62, .6));
      if (seen.z < 0.) discard;                             // mặt sau của hình chóp
      vec4 paint = texture(art, spot, -.6);                 // nan lá và hoa sen đã chạm nổi sẵn trong tranh
      vec3 rgb = mix(paint.rgb / max(paint.a, .01), vec3(.447, .09, .106), texture(verse, spot, -.6).a * look.x);
      vec3 shade = mix(vec3(.72, .58, .52), vec3(1.03, 1.02, 1), smoothstep(-.12, .95, dot(seen, light)));      // phía khuất ngả nâu đỏ, không xám
      color = vec4(min(rgb * mix(vec3(1), shade, look.y), 1.), 1) * paint.a * look.z;
    }`, ["turn", "ring", "persp", "high", "art", "verse", "look"]);
  // Hình cắt giấy đứng trên vành nón, có viền giấy ngà. Kiệu dài nên uốn theo vành.
  const figure = dungShader(gl, CHIEU + `
    uniform vec4 size;                                     // rộng, cao, nhấc lên, ngả
    uniform vec3 stand;                                    // độ dựng đứng, uốn theo vành, xa vành
    uniform vec2 shift;
    out vec2 at;
    void main() {
      at = vec2(float(gl_VertexID >> 1) / 16., gl_VertexID & 1) * 1.12 - .06;
      float tall = (1. - at.y) * size.y * stand.x, u = (at.x - .5) * size.x + tall * size.w, r = ring.z;
      vec2 out_ = vec2(sin(ring.w), -cos(ring.w)), along = vec2(-out_.y, out_.x);
      vec2 flat_ = out_ * (r * stand.z + stand.y * (sqrt(max(r * r - u * u, 0.)) - r) + tall + size.z) + along * u;
      gl_Position = chieu(turn * vec3(flat_.x, 0, flat_.y), shift);
    }`, UON + `
    in vec2 at;
    out vec4 color;
    uniform sampler2D art;
    uniform vec4 look;                                     // bề dày viền giấy, chìm vào nền đỏ, đổ bóng, độ trong
    bool ngoai(vec2 p) { return any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1))); }
    float than(vec2 p) { return ngoai(p) ? 0. : smoothstep(.5, .85, texture(art, p).a); }
    void main() {
      vec2 p = at;
      bool empty = buoc(p);
      if (empty || textureLod(art, p, 5.).a < .004) discard;                // phần trống quanh hình
      p = lay(p);
      if (look.z > 0.) {
        color = vec4(vec3(.13, .015, .02), 1) * (ngoai(p) ? 0. : textureLod(art, p, 3.).a) * look.z * look.w;
        return;
      }
      vec4 paint = ngoai(p) ? vec4(0) : texture(art, p, -.8);
      float body = than(p), edge = body;
      if (look.x > 0. && body < 1.) for (int i = 0; i < 8; i++) edge = max(edge, than(p + look.x * vec2(cos(float(i) * .7854), sin(float(i) * .7854) / ratio)));
      vec3 rgb = mix(vec3(.965, .9, .835), paint.rgb / max(paint.a, .01), body);
      float grey = dot(rgb, vec3(.3, .5, .2));
      rgb = mix(rgb, mix(vec3(.31, .05, .066), vec3(.58, .19, .19), smoothstep(.1, .95, grey)), look.y);
      color = vec4(rgb, 1) * edge * look.w;
    }`, ["turn", "ring", "persp", "high", "size", "stand", "shift", "root", "sway", "stride", "clock", "ratio", "art", "look"]);
  const paste = dungShader(gl, "out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(at * 2. - 1., 0, 1); }",
    "in vec2 at; out vec4 color; uniform sampler2D art; void main() { color = texture(art, at); }", ["art"]);
  if (!sheet || !cone || !figure || !paste) return null;

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const upload = (picture, wrap = gl.CLAMP_TO_EDGE) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  };
  // Hình nào khách đã thay bằng ảnh khác cỡ thì bỏ hình đó, đoàn rước vẫn đi.
  const art = {};
  async function load(name) {
    const image = document.querySelector('img[data-roi="' + name + '"]'), move = ROI[name];
    try {
      await image.decode();
      if (image.naturalWidth === move.co[0] && image.naturalHeight === move.co[1]) art[name] = upload(image);
    } catch { /* ảnh ngoài miền hoặc lỗi tải: bỏ qua */ }
  }
  let face, paper, verse;
  try {
    const [top, grain] = opening.querySelectorAll(".mat-non img");
    await Promise.all([top.decode(), grain.decode(), document.fonts.load("italic 380 40px Fraunces", "Nón mưa")]);
    face = upload(top);
    paper = upload(grain, gl.REPEAT);
    verse = upload(inTho());
    await Promise.all([...new Set([...DOAN, ...CANH].map(([name]) => name))].map(load));
  } catch { return null; }

  // Câu thơ ở bìa chạy thành vòng tròn, chữ tự co cho vừa một vòng.
  function inTho() {
    const side = 1024, sheet = document.createElement("canvas"), pen = sheet.getContext("2d"), radius = side * .497 * .455;
    sheet.width = sheet.height = side;
    const lines = document.getElementById("cau-tho-bia").innerHTML.split(/<br\s*\/?>/i).map(line => line.replace(/<[^>]+>|&nbsp;/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!lines.length) return sheet;
    const round = 2 * Math.PI * radius, measure = size => {
      pen.font = "italic 380 " + size + "px Fraunces, serif";
      return lines.reduce((sum, line) => sum + pen.measureText(line).width, 0);
    };
    const size = Math.min(50, 50 * round / (measure(50) + lines.length * 85)), gap = (round - measure(size)) / lines.length;
    pen.translate(side / 2, side / 2);
    let run = 0;
    for (const line of lines) {
      const chars = [...line.normalize("NFC")];
      chars.forEach((char, i) => {
        const from = pen.measureText(chars.slice(0, i).join("")).width, half = pen.measureText(char).width / 2;
        pen.save();
        pen.rotate((run + from + half) / radius);
        pen.fillText(char, -half, -radius + size * .3);
        pen.restore();
      });
      run += pen.measureText(line).width + gap;
      pen.save();                                           // cánh sen nhỏ ngăn hai câu
      pen.rotate((run - gap / 2) / radius);
      pen.translate(0, -radius);
      for (const turn of [-.8, 0, .8]) {
        pen.save();
        pen.translate(0, size * .22);
        pen.rotate(turn);
        pen.beginPath();
        pen.moveTo(0, 0);
        pen.quadraticCurveTo(size * .2, -size * .3, 0, -size * .56);
        pen.quadraticCurveTo(-size * .2, -size * .3, 0, 0);
        pen.fill();
        pen.restore();
      }
      pen.restore();
    }
    return sheet;
  }

  let spun = .5, before = 0, from = null, goal = 0, fine = Math.min(devicePixelRatio || 1, 2), pace = .016;
  const behind = {}, front = {};
  function draw(time, since) {
    if (!opening.clientWidth) return;
    const q = opening.clientWidth / 100, H = opening.clientHeight / q, dt = Math.min(.05, time - before);
    before = time;
    // Máy yếu dưới 28 khung mỗi giây thì vẽ thưa điểm ảnh hơn
    pace += (dt - pace) * .12;
    if (pace > .036 && fine > 1 && time > .5) { fine = Math.max(1, fine * .75); pace = .016; }
    const w = Math.round(q * 100 * fine), h = Math.round(q * H * fine);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Lúc nghỉ: nón nằm giữa hàng chữ tên và dải mây dưới chân
    const du = clamp((H - 178) / 40) * 40, low = 43 + du * .13;
    const rest = { r:49 + du * .21, y:H - low - 13 - du * .06 };
    // Lúc đậu: trùng khít chiếc nón trong tranh bìa
    const wide = hat.offsetWidth / q * 1.72, land = { r:wide * 440 / 892, y:(hat.offsetTop + hat.offsetHeight) / q + pair.offsetWidth / q * .66 - wide * 108 / 892 };
    const enter = smooth(time / 1.7), tip = smooth((since - .28) / 1.12), gone = since > 0 ? since : 0;
    const wave = 1 - tip, press = 1 - .05 * Math.sin(Math.PI * clamp(gone / .36));
    const r = mix(rest.r * mix(.8, 1, enter), land.r, tip) * press, y = mix(rest.y + (1 - enter) * 46, land.y, tip);
    if (since > 0) {
      // Xoay nhanh thêm rồi dừng đúng lúc một đóa sen quay ra trước
      if (from === null) { from = spun; goal = Math.ceil((spun + 3.4) / (Math.PI / 3)) * Math.PI / 3; }
      spun = mix(from, goal, 1 - (1 - clamp(gone / 1.4)) ** 2.2);
    } else spun += dt * .15;
    const pitch = mix(Math.PI / 2 - .1 - .07 * Math.sin(time * .55), NGHIENG, tip), yaw = (.1 * Math.sin(time * .43 + 1)) * wave;
    const [sp, cp, sy, cy] = [Math.sin(pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw)];
    const turn = [cy, 0, -sy, sp * sy, cp, sp * cy, cp * sy, -sp, cp * cy];     // Ry(yaw) · Rx(pitch), xếp theo cột
    const persp = .2 * wave;

    const use = (shader, spin = 0) => {
      const { program, at } = shader;
      gl.useProgram(program);
      gl.uniform1f(at.high, H);
      if (at.turn) { gl.uniformMatrix3fv(at.turn, false, turn); gl.uniform4f(at.ring, 50, y, r, spin); gl.uniform1f(at.persp, persp); }
      return at;
    };
    const bind = (texture, slot = 0) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, texture); };
    // Mỗi lớp giấy: [tâm x, tâm y, nửa rộng, nửa cao], [phóng, số vân, sáng tối, nét viền]
    const layers = (slot, list, shade) => {
      const holes = list.flatMap(item => item[0]), looks = list.flatMap(item => item[1]), key = [w, h, shade, ...holes, ...looks].join();
      const calm = key === slot.key;                         // giống hệt khung trước: hai lớp giấy đang đứng yên
      if (!calm || !slot.ready) {
        if (calm) {
          slot.texture ||= gl.createTexture();
          slot.target ||= gl.createFramebuffer();
          bind(slot.texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
          gl.bindFramebuffer(gl.FRAMEBUFFER, slot.target);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, slot.texture, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        const at = use(sheet);
        bind(paper);
        gl.uniform4fv(at.hole, holes);
        gl.uniform4fv(at.look, looks);
        gl.uniform4f(at.disc, 50, y, r, shade);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        slot.ready = calm;
        slot.key = key;
      }
      if (!calm) return;
      gl.useProgram(paste.program);
      bind(slot.texture);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const open = (start, long, far) => far * smooth((gone - start) / long) ** 1.6;

    layers(behind, [
      [[50, H * .49, 61, H * .515], [1 + (1 - enter) * .25 + open(.12, 1.15, 5), 40, 1, .5]],
      [[50, y, 26, 26], [gone > .2 ? open(.2, 1.36, 9) : 0, 14, .86, .5]],
    ], .5 * enter * (1 - smooth(gone / .5)));

    // Cảnh làng chìm trong nền giấy, rồi tới đoàn rước
    const at = use(figure), fade = 1 - smooth((gone - .3) / .55), push = 1 + 1.25 * smooth((gone - .1) / 1.1) ** 1.5;
    bind(null);
    const sprite = (name, angle, scale, order, walking) => {
      const move = ROI[name], [pw, ph] = move.co, unit = .044 * (.82 + du * .0045) * scale;
      const tall = nay((time - .55 - order * .11) / .75);
      if (!art[name] || tall <= 0 || fade <= 0) return;
      const beat = time * (move.nhip || 0) * Math.PI + order * 1.37;
      bind(art[name]);
      const close = taoDang(gl, at, walking ? move : {}, 1, beat);
      gl.uniform4f(at.ring, 50, y, r, angle);
      gl.uniform1f(at.clock, time + order);
      gl.uniform1f(at.ratio, ph / pw);
      gl.uniform4f(at.size, pw * unit, ph * unit, walking ? close * ph * unit * .011 - .35 : -2.4, walking ? Math.sin(beat) * .019 * (move.lac || 1) : 0);
      gl.uniform3f(at.stand, tall, 1, push);
      for (const cast of walking ? [.42, 0] : [0]) {
        gl.uniform2f(at.shift, cast ? .7 : 0, cast ? 1.1 : 0);
        gl.uniform4f(at.look, walking ? .3 / (pw * unit) : 0, walking ? 0 : 1, cast, fade);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 34);
      }
    };
    CANH.forEach(([name, angle, scale], i) => {
      const placed = angle * Math.PI / 180 - spun;
      if (Math.cos(placed) > -.1) sprite(name, placed, scale, i * .5, false);
    });
    const roam = Math.sin(time * .21) * .035;                // cả đoàn khi nhanh khi chậm hơn nón một chút
    DOAN.forEach(([name, angle, scale], i) => sprite(name, angle * Math.PI / 180 * (57.6 / rest.r) ** .5 + roam, scale, Math.abs(i - 3) + (i > 3 ? .5 : 0), true));

    const top = use(cone, spun);
    bind(verse, 1);
    bind(face, 0);
    gl.uniform1i(top.art, 0);
    gl.uniform1i(top.verse, 1);
    gl.uniform3f(top.look, .92 * (1 - smooth(gone / .7)), wave, 1 - smooth((gone - 1.42) / .16));
    gl.drawArrays(gl.TRIANGLES, 0, 3 * MUI);
    gl.activeTexture(gl.TEXTURE0);

    layers(front, [
      [[50, H - low - 84, 74, 84], [1 + (1 - enter) * .3 + open(.02, 1.15, 5), 38, 1.04, .75]],
      [[50, H - low - 90, 71, 84 + 1], [1 + (1 - enter) * .18 + open(.1, 1.15, 5), 34, .92, .5]],
    ], 0);
  }
  opening.prepend(canvas);
  opening.classList.add("co-man");
  // Máy thu hồi WebGL giữa chừng thì trả về màn tĩnh
  const fall = () => { canvas.remove(); opening.classList.replace("co-man", "tinh"); };
  canvas.addEventListener("webglcontextlost", fall);
  return { draw, live:() => canvas.isConnected, stop() {
    canvas.removeEventListener("webglcontextlost", fall);
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } };
}

// Nón đậu xong thì đôi chim én cắp quai nhấc nón khỏi mặt đôi trẻ, rồi lượn giữ nón trên đầu hai người.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cover = document.getElementById("bia"), scene = cover.querySelector(".scene");
  const hat = scene.querySelector(".non"), pair = scene.querySelector(".pair");
  const straps = [...scene.querySelectorAll(".quai path")], birds = [...scene.querySelectorAll(".en")];
  const wings = birds.map(bird => bird.querySelectorAll("i"));
  const invitation = cover.parentElement;
  const opening = document.getElementById("mo-dau"), still = document.querySelector('meta[name="vhc-editor-canvas"]') || reduced.matches;
  const DAU = 1.42, DON = .35;                               // giây từ lúc chạm tới lúc nón 3D đậu trước mặt đôi trẻ; chim bay vào sớm hơn từng này
  let curtain;
  if (still || invitation.classList.contains("sealed")) dungManMo(opening, hat, pair, still).then(made => {
    if (!made) { opening.classList.add("tinh"); return; }
    if (still) {                                            // trong Xưởng và khi giảm chuyển động: một khung đứng yên
      const once = () => { if (opening.clientHeight) made.draw(9, 0); };
      once();
      new ResizeObserver(once).observe(opening);
      return;
    }
    if (opened > 0) { made.stop(); return; }                // khách đã chạm trước khi tranh tải xong
    curtain = made;
    shown = clock;
    wake();
  });
  if (document.querySelector('meta[name="vhc-editor-canvas"]')) return;
  let shown = 0, unit, opened = invitation.classList.contains("sealed") ? 0 : -9, clock = 0, before = 0, visible = true, queued = 0;
  const measure = () => {
    unit = { q:scene.clientWidth / 100, w:hat.offsetWidth, h:hat.offsetHeight, x:hat.offsetLeft + hat.offsetWidth / 2, y:hat.offsetTop + hat.offsetHeight, wd:pair.offsetWidth };
  };

  function place(time) {
    const { q, w, h, x, y, wd } = unit;
    const since = opened ? time - opened - (curtain ? DAU - DON : 0) : -1;   // số giây từ lúc chim bắt đầu bay vào
    const waiting = curtain && since < DON;                 // nón 3D còn đang xoay về, nón trong tranh chờ sẵn phía sau
    hat.style.visibility = waiting ? "hidden" : "";
    straps[0].parentNode.style.opacity = curtain ? clamp((since - DON) / .25) : 1;
    const lift = opened < 0 ? 1 : smooth((since - .72) / 1.35);
    const settle = Math.exp(-Math.max(0, since - 1.7) * 1.5);
    const idle = reduced.matches ? 0 : 1;
    const sag = opened < 0 ? 0 : Math.sin(clamp((since - .55) / .3) * Math.PI) * 1.6;   // nón trĩu xuống trước khi được nhấc
    const drop = (1 - lift) * wd * .66 + sag * q - lift * (Math.sin(time * 1.5) * 1.1 * idle + 1.2) * q;
    const size = mix(1.72, 1, lift);
    const tilt = idle * (Math.sin(time * 1.15) * 1.5 * lift + Math.sin((since - .8) * 5) * 5 * settle * lift);
    const drift = idle * lift * Math.sin(time * .9) * .9 * q;
    hat.style.transform = `translate(${drift.toFixed(2)}px,${drop.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) scale(${size.toFixed(4)})`;

    [-1, 1].forEach((side, i) => {
      // Mép nón, chỗ buộc quai
      const turn = tilt * Math.PI / 180, rx = side * w * .475 * size, ry = -h * .225 * size;
      const ax = x + drift + rx * Math.cos(turn) - ry * Math.sin(turn), ay = y + drop + rx * Math.sin(turn) + ry * Math.cos(turn);
      // Đầu quai: thả lỏng khi chưa mở, sau đó đi theo mỏ chim
      const loose = [ax - side * 2.4 * q + Math.sin(time * 1.4 + i * 2) * .9 * q * idle, ay + 25 * q];
      const hover = [x + side * (w * .5 + 5.5 * q) + Math.sin(time * 1.1 + i * 2.4) * 1.1 * q * idle, y - h * 1.02 - 2 * q + Math.sin(time * 1.9 + i * 1.7) * 1.3 * q * idle];
      const come = opened < 0 ? 1 : clamp((since - i * .1) / .62), rise = opened < 0 ? 1 : smooth((since - .66 - i * .05) / 1.1);
      const start = [side < 0 ? -26 * q : 126 * q, loose[1] - 62 * q];
      const glide = 1 - (1 - come) ** 2;
      const beak = [mix(mix(start[0], loose[0], glide), hover[0], rise), mix(mix(start[1], loose[1], glide) + Math.sin(come * Math.PI) * 9 * q, hover[1], rise)];
      const held = come >= 1, end = held ? beak : loose;
      const slack = mix(9, 3, rise) * q;
      const mx = (ax + end[0]) / 2 + side * slack * (held ? .5 : .9), my = (ay + end[1]) / 2 + (held ? slack : 0);
      straps[i].setAttribute("d", `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}` +
        (held ? `q${(side * 2.4 * q).toFixed(1)} ${(3 * q).toFixed(1)} ${(side * (1.2 + Math.sin(time * 5 + i) * .7 * idle) * q).toFixed(1)} ${(7 * q).toFixed(1)}` : ""));
      const bird = birds[i];
      bird.hidden = opened === 0;
      if (bird.hidden) return;
      // Mỏ chim ở (99%, 8%) của ảnh. Con bên phải được lật gương.
      const bw = 17 * q, bh = bw * 152 / 360, nose = mix(16, -16, rise) + Math.sin(time * 1.7 + i) * 3 * idle;
      bird.style.transformOrigin = "99% 8%";
      bird.style.transform = `translate(${(beak[0] - bw * .99).toFixed(2)}px,${(beak[1] - bh * .08).toFixed(2)}px) scaleX(${-side}) rotate(${nose.toFixed(2)}deg)`;
      const speed = mix(27, 17, rise), beat = idle ? Math.sin(time * speed + i * 1.3) : .75;
      const flap = Math.max(.14, Math.abs(.12 + .88 * beat)) * (beat < -.136 ? -1 : 1);   // cánh dẹt hẳn sẽ hiện thành một vạch đen
      wings[i].forEach((wing, near) => { wing.style.transform = `scaleX(-1) rotate(${(near ? 4 : -14) + beat * 8}deg) scaleY(${(near ? flap : flap * .92).toFixed(3)})`; });
    });
  }

  function step(ms) {
    queued = 0;
    clock += Math.min(curtain && opened ? .2 : .05, (ms - before) / 1000 || 0);   // lúc mở phải theo kịp đồng hồ của CSS dù máy chậm
    before = ms;
    if (curtain && !curtain.live()) curtain = null;
    if (curtain) {
      const gone = opened > 0 ? clock - opened : 0;
      if (gone < DAU + .3) curtain.draw(clock - shown, gone);
      else {
        curtain.stop();
        curtain = null;
        opened += DAU - DON;
        document.dispatchEvent(new Event("vhc:man-tan"));
      }
    }
    if (opened) place(clock);
    if (visible && !document.hidden) queued = requestAnimationFrame(step);
  }
  const wake = () => { if (!queued && !reduced.matches) { before = performance.now(); queued = requestAnimationFrame(step); } };
  measure();
  place(0);
  // Ảnh nón tải xong mới có chiều cao thật.
  hat.decode().catch(() => {}).then(() => { measure(); place(clock); });
  new ResizeObserver(() => { measure(); place(clock); }).observe(scene);
  document.addEventListener("vhc:mo-thiep", () => {
    if (reduced.matches) { opened = -9; place(0); return; }
    opened = clock || .001;
    setTimeout(() => {
      document.dispatchEvent(new CustomEvent("vhc:giay-vun", { detail:{ element:pair, count:26 } }));
    }, curtain ? 2220 : 1150);
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }).observe(cover);
  document.addEventListener("visibilitychange", wake);
})();

// Hai tấm ảnh dâu rể tự lật liên tục. Tấm giấy nhấc khỏi nền, xoay một vòng nửa rồi đáp xuống mặt ảnh kế tiếp; hai mép đi sau
// phần giữa nên giấy cong mềm chứ không quay cứng như cánh cửa. Chú rể lật trước, cô dâu lật theo ngược chiều.
// Chỉ vẽ WebGL2 trong lúc lật, lúc nghỉ là ảnh thường. Không vẽ được thì lật bằng CSS.
(() => {
  if (document.querySelector('meta[name="vhc-editor-canvas"]')) return;
  const NGHI = 1500, LAT = 2, SAU = .34;                     // mili giây đứng yên giữa hai lượt, số giây một lượt lật, cô dâu lật sau từng này giây
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const couple = document.querySelector(".couple");
  const cards = [...couple.querySelectorAll(".card")].map((element, i) => ({ element, way:i ? -1 : 1, late:i * SAU, shown:0,
    faces:[...element.querySelectorAll("img")].filter(image => image.getAttribute("src")) }));
  let visible = false, paper;
  const front = card => card.faces[card.shown], back = card => card.faces[(card.shown + 1) % card.faces.length];
  function change(card) {
    front(card).classList.remove("truoc");
    card.shown = (card.shown + 1) % card.faces.length;
    front(card).classList.add("truoc");
  }

  function dungGiay() {
    const canvas = document.createElement("canvas"), pad = document.createElement("canvas"), pen = pad.getContext("2d");
    const gl = canvas.getContext("webgl2", { premultipliedAlpha:true, antialias:true });
    if (!gl) return null;
    // cho: bề ngang và dọc tính từ tâm tấm giấy, đơn vị là nửa bề rộng. Trả về chỗ đứng trong không gian và góc giấy tại đó.
    const names = ["center", "size", "view", "time", "way", "unit", "ink", "near", "far"];
    const GIAY = `
      uniform vec2 center, size, view;
      uniform float time, way, unit, ink;                    // ink: độ đậm, tấm giấy và bóng của nó dùng riêng
      const float PI = 3.14159265;
      float goc(float t) {                                   // lò xo hãm: bắt đầu êm, lật quá đà một chút rồi nằm lại
        t = max(t, 0.);
        float left = exp(-2.75 * t) * (cos(2.95 * t) + .932 * sin(2.95 * t));
        return way * PI * (1. - left * (1. - smoothstep(1.35, 1.8, t)));
      }
      float nhac() { return smoothstep(0., .46, time) * (1. - smoothstep(.56, 1.55, time)); }
      vec4 giay(vec2 at) {
        vec3 spot = vec3(0, at.y, 0);
        float angle = 0., hang = .6 + .4 * (1. - at.y * size.x / size.y);
        for (int i = 0; i <= 16; i++) {
          float s = at.x * float(i) / 16.;
          angle = goc(time - .19 * s * s * hang);
          float part = (i == 0 || i == 16 ? .5 : 1.) * at.x / 16.;
          spot.xz += vec2(cos(angle), sin(angle)) * part;
        }
        return vec4(spot, angle);
      }`;
    const sheet = dungShader(gl, GIAY + `
      out vec2 on;
      out vec3 spot;
      out float angle;
      void main() {
        int cell = gl_VertexID / 6, corner = gl_VertexID % 6;
        vec2 step = vec2(corner == 1 || corner == 3 || corner == 4, corner == 2 || corner == 4 || corner == 5);
        on = (vec2(cell % 40, cell / 40) + step) / vec2(40, 8);
        vec4 bent = giay(vec2(on.x * 2. - 1., (1. - on.y * 2.) * size.y / size.x));
        angle = bent.w;
        float lift = nhac(), roll = lift * way * .045, pitch = lift * .1;
        spot = bent.xyz;
        spot.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * spot.xy;
        spot.yz = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch)) * spot.yz;
        spot.z += lift * 1.05;
        float far = 12.;                                     // mắt nhìn cách trang sáu lần bề rộng tấm ảnh
        vec2 px = center + vec2(spot.x, -spot.y) * size.x * far / (far - spot.z);
        float w = (far - spot.z) / far;
        gl_Position = vec4(vec2(px.x / view.x * 2. - 1., 1. - px.y / view.y * 2.) * w, -spot.z * .1 * w, w);
      }`, `
      in vec2 on;
      in vec3 spot;
      in float angle;
      out vec4 color;
      uniform sampler2D near, far;
      uniform float ink;
      void main() {
        vec3 normal = vec3(-sin(angle), 0, cos(angle)), eye = normalize(vec3(0, 0, 12) - spot), light = normalize(vec3(-.55, .5, .95));
        bool turned = dot(normal, eye) < 0.;
        if (turned) normal = -normal;
        vec3 look = turned ? texture(far, vec2(1. - on.x, on.y), -.4).rgb : texture(near, on, -.4).rgb;
        vec3 middle = normalize(light + vec3(0, 0, 1));
        look *= mix(vec3(.6, .44, .4), vec3(1), clamp(dot(normal, light) / light.z, 0., 1.04));   // nằm phẳng thì đúng bằng màu ảnh
        look += vec3(1, .93, .84) * .09 * max(0., pow(max(dot(normal, middle), 0.), 26.) - pow(middle.z, 26.));   // vệt sáng lướt qua lúc giấy đón đèn
        color = vec4(look, 1) * ink;
      }`, names);
    const shade = dungShader(gl, GIAY + `
      out vec2 px;
      flat out vec4 box;
      flat out vec2 soft;
      void main() {
        float a = giay(vec2(-1, 0)).x, b = giay(vec2(1, 0)).x, lift = nhac();
        vec2 slide = vec2(lift * size.x * .2, unit * 1.2 + lift * size.x * .24);
        box = vec4(center.x + min(a, b) * size.x + slide.x, center.y - size.y + slide.y, center.x + max(a, b) * size.x + slide.x, center.y + size.y + slide.y);
        soft = vec2(unit * 1.3 + lift * size.x * .13, .349 * (1. - .35 * lift) * ink);
        vec2 grow = vec2(gl_VertexID & 1, gl_VertexID >> 1);
        px = mix(box.xy - soft.x * 3., box.zw + soft.x * 3., grow);
        gl_Position = vec4(px.x / view.x * 2. - 1., 1. - px.y / view.y * 2., .9, 1);
      }`, `
      in vec2 px;
      flat in vec4 box;
      flat in vec2 soft;
      out vec4 color;
      vec2 erf(vec2 x) { vec2 t = x * x; return sign(x) * sqrt(1. - exp(-t * (1.2732 + .147 * t) / (1. + .147 * t))); }
      void main() {
        vec2 edge = .5 * (erf((px - box.xy) / soft.x / 1.4142) - erf((px - box.zw) / soft.x / 1.4142));
        color = vec4(vec3(84, 36, 30) / 255., 1) * edge.x * edge.y * soft.y;
      }`, names);
    if (!sheet || !shade) return null;
    couple.append(canvas);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const keen = gl.getExtension("EXT_texture_filter_anisotropic"), skins = new Map();
    let dense;

    // Chép ảnh vào texture với đúng phần cắt mà CSS đang hiện
    function skin(image, w, h) {
      const key = [image.src, w, h, dense].join();
      if (skins.get(image)?.key === key) return skins.get(image).texture;
      const { naturalWidth:nw, naturalHeight:nh } = image, zoom = Math.max(w / nw, h / nh);
      const [px, py] = getComputedStyle(image).objectPosition.split(" ").map(value => parseFloat(value) / 100);
      pad.width = Math.round(w * dense * 1.4);              // dày hơn màn hình một chút để lúc nghiêng vẫn nét
      pad.height = Math.round(h * dense * 1.4);
      pen.imageSmoothingQuality = "high";
      pen.scale(pad.width / w, pad.height / h);
      pen.drawImage(image, (w - nw * zoom) * px, (h - nh * zoom) * py, nw * zoom, nh * zoom);
      gl.deleteTexture(skins.get(image)?.texture);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pad);   // ảnh mở từ ổ đĩa thì lệnh này báo lỗi, chuyển sang lật bằng CSS
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (keen) gl.texParameterf(gl.TEXTURE_2D, keen.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      skins.set(image, { key, texture });
      return texture;
    }

    function measure(turning) {
      const area = canvas.getBoundingClientRect(), unit = couple.closest(".invitation").clientWidth / 100;
      dense = Math.min(devicePixelRatio, Math.sqrt(2.4e6 / (area.width * area.height)));
      const w = Math.round(area.width * dense), h = Math.round(area.height * dense);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width:w, height:h });
      gl.viewport(0, 0, w, h);
      for (const { program, at } of [shade, sheet]) {
        gl.useProgram(program);
        gl.uniform2f(at.view, area.width, area.height);
        gl.uniform1f(at.unit, unit);
        gl.uniform1i(at.far, 1);
      }
      for (const card of turning) {
        const box = card.element.getBoundingClientRect();
        card.place = [box.x - area.x + box.width / 2, box.y - area.y + box.height / 2, box.width / 2, box.height / 2];
        card.skins = [skin(front(card), box.width, box.height), skin(back(card), box.width, box.height)];
      }
    }

    // ink: tấm giấy đậm bao nhiêu. shaded: có tự đổ bóng không, ảnh thật đang hiện bên dưới thì thôi.
    function draw(moving) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const { program, at } of [shade, sheet]) {
        gl.useProgram(program);
        const flat = program === sheet.program;
        if (flat) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
        for (const { card, time, ink, shaded } of moving) {
          const [x, y, w, h] = card.place;
          gl.uniform2f(at.center, x, y);
          gl.uniform2f(at.size, w, h);
          gl.uniform1f(at.time, time);
          gl.uniform1f(at.way, card.way);
          gl.uniform1f(at.ink, flat ? ink : +shaded);
          if (flat) card.skins.forEach((texture, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texture); });
          gl.drawArrays(flat ? gl.TRIANGLES : gl.TRIANGLE_STRIP, 0, flat ? 40 * 8 * 6 : 4);
        }
      }
      gl.activeTexture(gl.TEXTURE0);
    }
    return { measure, draw, live:() => !gl.isContextLost(), stop:() => canvas.remove() };
  }

  // Tranh vẽ hiện trước một khung rồi ảnh thật mới ẩn. Lúc đáp xuống thì ảnh thật hiện bên dưới, tranh vẽ mờ dần đi, nên không chớp.
  const latGiay = turning => new Promise(done => {
    let start;
    const show = card => { change(card); card.element.classList.remove("dang-lat"); };
    turning.forEach(card => { card.stage = "cho"; });
    requestAnimationFrame(function tick(ms) {
      start ??= ms;
      const moving = [];
      for (const card of turning) {
        const time = (ms - start) / 1000 - card.late;
        if (time < 0 || card.stage === "xong") continue;
        if (!paper.live()) { if (card.stage !== "dap") show(card); card.stage = "xong"; continue; }
        const hidden = card.stage === "bay";
        if (card.stage === "cho") card.stage = "bay";
        else if (card.stage === "bay" && time < LAT) card.element.classList.add("dang-lat");
        else if (card.stage === "bay") { show(card); card.stage = "dap"; }
        const ink = 1 - clamp((time - LAT) / .18);
        if (ink > 0) moving.push({ card, time:Math.min(time, LAT), ink, shaded:hidden && time < LAT });
        else if (card.stage === "dap") card.stage = "xong";
      }
      if (paper.live()) paper.draw(moving);
      if (turning.every(card => card.stage === "xong")) done(); else requestAnimationFrame(tick);
    });
  });

  const latCss = async card => {
    await cho(card.late * 1000);
    const half = card.way * 90;
    await card.element.animate({ transform:["none", `rotateY(${half}deg)`], transformOrigin:["50% 50%", "50% 50%"] }, { duration:420, easing:"ease-in", fill:"forwards" }).finished;
    change(card);
    card.element.getAnimations().filter(motion => !motion.animationName).forEach(motion => motion.cancel());
    await card.element.animate({ transform:[`rotateY(${-half}deg)`, "none"], transformOrigin:["50% 50%", "50% 50%"] }, { duration:620, easing:"cubic-bezier(.2,.7,.3,1)" }).finished;
  };

  const cho = ms => new Promise(done => setTimeout(done, ms));
  async function run() {
    for (;;) {
      await cho(NGHI);
      // Chờ khách cuộn tới và hai tấm ảnh đã dựng dậy xong
      if (!visible || document.hidden || cards.some(({ element }) => element.matches(".nam") || element.getAnimations().some(motion => motion.playState === "running"))) continue;
      for (const card of cards) {
        await Promise.all(card.faces.map(image => { image.loading = "eager"; return image.decode().catch(() => {}); }));
        if (!front(card).naturalWidth) continue;
        const now = front(card);
        card.faces = card.faces.filter(image => image.naturalWidth);
        card.shown = card.faces.indexOf(now);
      }
      const turning = cards.filter(card => card.faces.length > 1 && front(card).naturalWidth);
      if (!turning.length) return;
      if (reduced.matches) { turning.forEach(change); await cho(1800); continue; }
      try {
        if (paper === undefined || paper && !paper.live()) { paper?.stop(); paper = paper ? null : dungGiay(); }
        paper?.measure(turning);
      } catch { paper?.stop(); paper = null; }
      if (paper) await latGiay(turning); else await Promise.all(turning.map(latCss));
    }
  }
  cards.forEach(card => { if (card.faces.length && !front(card).classList.contains("truoc")) front(card).classList.add("truoc"); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold:.3 }).observe(couple);
  run();
})();

// Cánh hoa giấy ngà và đỏ rượu tung lên rồi chao xuống. controls.js báo chỗ tung qua sự kiện "vhc:giay-vun".
// Cảnh rước dâu ở lời kết tạm dừng khi ra khỏi màn hình.
(() => {
  if (document.querySelector('meta[name="vhc-editor-canvas"]') || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  new IntersectionObserver(([entry]) => entry.target.classList.toggle("nghi", !entry.isIntersecting)).observe(document.querySelector(".ve-chung"));

  const colors = ["#72171b", "#f9efe4", "#a14b48", "#ecd6c4"];
  let canvas, pen, bits = [], last = 0;
  function tick(ms) {
    const dt = Math.min(.04, (ms - last) / 1000), dense = canvas.width / canvas.clientWidth;
    last = ms;
    pen.setTransform(dense, 0, 0, dense, 0, 0);
    pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    bits = bits.filter(bit => bit.life > 0 && bit.y < canvas.clientHeight + 20);
    for (const bit of bits) {
      bit.life -= dt;
      bit.vy += 420 * dt;
      bit.vx *= 1 - 1.6 * dt;
      if (bit.vy > 74) bit.vy += (74 - bit.vy) * Math.min(1, 5 * dt);
      bit.spin += bit.turn * dt;
      bit.x += (bit.vx + Math.sin(bit.spin * 1.3) * 34) * dt;
      bit.y += bit.vy * dt;
      pen.save();
      pen.translate(bit.x, bit.y);
      pen.rotate(bit.spin * .6);
      pen.scale(1, Math.cos(bit.spin * 2));
      pen.globalAlpha = Math.min(1, bit.life * 1.6);
      pen.fillStyle = bit.color;
      pen.beginPath();
      pen.moveTo(0, -bit.size);
      pen.quadraticCurveTo(bit.size * .9, -bit.size * .1, 0, bit.size * .7);
      pen.quadraticCurveTo(-bit.size * .9, -bit.size * .1, 0, -bit.size);
      pen.fill();
      pen.restore();
    }
    if (bits.length) requestAnimationFrame(tick);
    else { canvas.remove(); canvas = null; }
  }
  document.addEventListener("vhc:giay-vun", ({ detail:{ element, count } }) => {
    const box = element.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const idle = !canvas;
    if (idle) {
      canvas = document.createElement("canvas");
      canvas.className = "bay-giay";
      canvas.setAttribute("aria-hidden", "true");
      document.querySelector(".tools").before(canvas);
      const dense = Math.min(devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dense;
      canvas.height = canvas.clientHeight * dense;
      pen = canvas.getContext("2d");
    }
    const left = canvas.getBoundingClientRect().left;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (.14 + .72 * Math.random()), force = 210 + 260 * Math.random();
      bits.push({ x:box.left - left + box.width * (.3 + .4 * Math.random()), y:box.top + box.height * .25, vx:Math.cos(angle) * force, vy:Math.sin(angle) * force,
        size:6 + 6 * Math.random(), spin:6 * Math.random(), turn:3 + 5 * Math.random(), life:2.6 + 1.4 * Math.random(), color:colors[i % colors.length] });
    }
    if (idle) { last = performance.now(); requestAnimationFrame(tick); }
  });
})();
