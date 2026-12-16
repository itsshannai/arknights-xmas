// Every position on the sculpture belongs to a single letter, including those on the reverse.
function createPaperTree(records, read, open, accent) {
  const stage = document.querySelector('main');
  const canvas = stage.querySelector('canvas');
  const context = canvas.getContext('2d');
  const portrait = matchMedia('(max-aspect-ratio:1/1)');
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const star = document.getElementById('star');
  const wander = document.getElementById('wander');
  const hint = document.getElementById('hint');
  const tau = Math.PI * 2;
  const { sin, cos, abs, min, max } = Math;
  const mix = (a, b, v) => a + (b - a) * v;
  const clamp = (v) => max(0, min(v, 1));
  const ease = (v) => v * v * (3 - 2 * v);
  const noise = (n) => Math.abs(Math.sin(n * 147.17 + 51.9) * 653.72) % 1;
  let w, h, cx, axis, tip, foot, top, span, radius, ratio;
  let turn = 0,
    velocity = 0,
    clock = 0,
    orbitTime = 0,
    last = 0,
    frame;
  let hover = null,
    drag = null,
    flight = null,
    spread = 0,
    expanded = false;
  let suspended = false,
    assembling = true;
  let tapped = null,
    lastReturned = null;
  const pieces = [];
  const order = [];
  const textures = [];
  const fullSize = [];
  const dust = Array.from({ length: 580 }, (_, i) => [noise(i), noise(i + 111), noise(i + 333)]);
  const crane = new Image();
  crane.src = 'assets/theatre/crane.webp';

  // Most mail is folded into the lit branches. Keep a few larger envelopes
  // on the outer wire. Every point has a sender and can be picked directly.
  const count = records.length;
  const angleAt = (v) => v * tau * 5.25 - 1.27;
  const rim = (v) => 0.075 + v * 0.95;
  const pitch = (v) => 0.052 + v * 0.845;
  const featured = Math.min(31, count);
  const roster = records.slice();
  // A seeded shuffle avoids clustering operators by rarity or release order.
  for (let n = count - 1; n > 0; n--) {
    const k = Math.floor(noise(n + 32) * (n + 1));
    [roster[n], roster[k]] = [roster[k], roster[n]];
  }
  for (let i = 0; i < count; i++) {
    const outer = i < featured;
    const seed = noise(i + 1);
    const u = outer ? (i + 0.45) / featured : (i - featured + 0.5) / (count - featured);
    const v = Math.sqrt(0.035 + u * 0.965) * 1.15 - 0.16;
    const index = i;
    const item = {
      record: roster[index],
      index,
      seed,
      outer,
      kind: outer ? (i % 4 === 1 ? 3 : i % 3 === 0 ? 1 : 0) : i % 5 === 1 ? 3 : i % 5 === 2 ? 1 : 0,
      azimuth: outer ? angleAt(v) : i * 2.39996,
      level: outer ? pitch(v) : 0.02 + v * 0.93,
      distance: rim(v) * (outer ? 1 : 0.35 + 0.6 * seed),
      lift: 0,
      x: 0,
      y: 0,
      z: 0,
      width: 0,
      height: 0,
      angle: 0,
    };
    pieces.push(item);
    order.push(item);
  }

  function bloom(center, edge) {
    const particle = document.createElement('canvas');
    particle.width = particle.height = 80;
    const brush = particle.getContext('2d');
    const halo = brush.createRadialGradient(40, 40, 0, 40, 40, 40);
    for (const [pos, alpha] of [
      [0, 'ff'],
      [0.08, 'ba'],
      [0.23, '55'],
      [0.52, '18'],
      [1, '00'],
    ])
      halo.addColorStop(pos, (pos < 0.2 ? center : edge) + alpha);
    brush.fillStyle = halo;
    brush.fillRect(0, 0, 80, 80);
    return particle;
  }
  const particle = bloom('#c2efff', '#5ebfe2');
  const ember = bloom('#ffe5b0', '#ffa049');
  const stamp = new Image();
  stamp.src = 'assets/dispatch/mark.svg';
  function warm(x, y, r, alpha = 1) {
    context.globalAlpha = clamp(alpha);
    context.drawImage(ember, x - r, y - r, 2 * r, 2 * r);
  }
  // A little roughness in the paper keeps the printed folds from reading
  // as solid plastic at arm's length. Make the four stocks just once.
  function envelope(kind) {
    const [paper, crease, shadow] = [
      ['#fff9ec', '#ded3bd', '#998574'],
      ['#eff6fa', '#b1c6d0', '#688394'],
      ['#9eb4bb', '#758d9f', '#415669'],
      ['#dc6652', '#a33530', '#701f20'],
    ][kind];
    const tile = document.createElement('canvas');
    tile.width = 640;
    tile.height = 352;
    const c = tile.getContext('2d');
    function shape(color, ...coords) {
      c.fillStyle = color;
      c.beginPath();
      for (let j = 0; j < coords.length; j += 2) c.lineTo(coords[j], coords[j + 1]);
      c.closePath();
      c.fill();
    }
    const wash = c.createLinearGradient(0, 0, 620, 360);
    wash.addColorStop(0, paper);
    wash.addColorStop(1, crease);
    c.fillStyle = wash;
    c.fillRect(0, 0, 640, 352);
    shape(shadow, 0, 352, 320, 98, 640, 352);
    shape(crease, 0, 352, 320, 106, 640, 352);
    shape(shadow, 0, 0, 640, 0, 640, 19, 320, 248, 0, 19);
    shape(paper, 0, 0, 640, 0, 640, 8, 320, 217, 0, 8);
    shape(wash, 0, 0, 640, 0, 640, 8, 320, 203, 0, 8);
    c.fillStyle = kind === 3 ? '#f4d7a3' : '#ab3732';
    c.beginPath();
    c.arc(320, 204, 41, 0, tau);
    c.fill();
    c.strokeStyle = kind === 3 ? '#9a4129' : '#f9d9ad';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(320, 204, 33, 0, tau);
    c.stroke();
    shape(c.strokeStyle, 320, 182, 339, 216, 301, 216);
    for (let i = 0; i < 33000; i++) {
      c.fillStyle = i % 2 ? '#100c0510' : '#fffefa16';
      c.fillRect(noise(i) * 640, noise(44 + i) * 352, 2, 2);
    }
    c.strokeStyle = '#fff5dd6e';
    c.lineWidth = 5;
    c.strokeRect(2, 2, 636, 348);
    return tile;
  }
  for (let kind = 0; kind < 4; kind++) {
    const image = envelope(kind);
    fullSize.push(image);
    const shades = [];
    for (let i = 0; i <= 8; i++) {
      const tile = document.createElement('canvas');
      tile.width = 96;
      tile.height = 53;
      const c = tile.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(image, 0, 0, tile.width, tile.height);
      c.fillStyle = 'rgba(4,20,41,' + (0.79 - i * 0.096) + ')';
      c.fillRect(0, 0, tile.width, tile.height);
      shades.push(tile);
    }
    textures.push(shades);
  }
  crane.onload = refresh;

  function size() {
    hover = null;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    ratio = min(devicePixelRatio, 2, Math.sqrt(3500000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const style = getComputedStyle(stage);
    axis = (w * parseFloat(style.getPropertyValue('--axis'))) / 100;
    tip = (h * parseFloat(style.getPropertyValue('--tip'))) / 100;
    foot = (h * parseFloat(style.getPropertyValue('--foot'))) / 100;
    top = tip + star.offsetWidth * 0.16;
    span = (foot - top) * 0.92;
    radius = min(span * 0.49, (w - axis) * 0.855);
    refresh();
  }
  function glow(x, y, r, alpha = 1) {
    context.globalAlpha = clamp(alpha);
    context.drawImage(particle, x - r, y - r, r * 2, r * 2);
  }
  function glint(x, y, r, alpha) {
    glow(x, y, r * 2.3, alpha);
    context.fillStyle = '#e3fbff';
    context.beginPath();
    context.moveTo(x, y - r);
    context.lineTo(x + r * 0.115, y - r * 0.11);
    context.lineTo(x + r * 0.75, y);
    context.lineTo(x + r * 0.1, y + r * 0.1);
    context.lineTo(x, y + r);
    context.lineTo(x - r * 0.1, y + r * 0.1);
    context.lineTo(x - r * 0.75, y);
    context.lineTo(x - r * 0.11, y - r * 0.11);
    context.fill();
  }
  function snowfall() {
    context.fillStyle = '#def1ff';
    for (let i = 0; i < dust.length; i++) {
      const [u, v, s] = dust[i];
      const drift = clock * (6 + s * 21) + sin(v * 32 + clock * 0.65) * 7;
      const x = (((w * u - drift) % w) + w) % w;
      const y = (h * v + clock * (10 + s * 39)) % h;
      context.globalAlpha = 0.07 + 0.56 * s * s;
      if (i % 27 === 0) glow(x, y, 1.7 + s * 6, 0.22 * s);
      else {
        context.beginPath();
        context.ellipse(x, y, 0.4 + s * s * 0.9, 0.56 + s * s * 1.85, 0.67, 0, tau);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }
  // A tier is a ring of folded, pointed boughs. Store the needle geometry
  // in a local frame, then rotate and project around the tree's vertical axis.
  const foliage = [];
  for (let j = 0; j < 9; j++) {
    const height = 0.16 + 0.099 * j;
    const width = 0.145 + 0.093 * j;
    const n = 10 + j * 2;
    const tier = [];
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + j * 2.31;
      const key = 71 * j + i;
      const r = width * (0.9 + noise(key) * 0.16);
      const y = height + (0.5 - noise(key + 12)) * 0.047;
      const length = 0.12 + 0.075 * width;
      const blade = (offset, reach, y0, brightness) => ({
        s: sin(a + offset) * r * reach,
        c: cos(a + offset) * r * reach,
        y: y0,
        light: brightness,
      });
      const base = blade(0.02, 0.32, y - length, 0);
      const tip = blade(0, 1, y, 0);
      const left = blade(-3.7 / n, 0.67, y - 0.25 * length, 0);
      const right = blade(3.7 / n, 0.73, y - 0.24 * length, 0);
      const ridge = blade(0.06, 0.85, y - 0.29 * length, 0);
      const polygons = [
        [base, left, ridge, tip],
        [base, right, ridge, tip],
      ];
      const flecks = [];
      for (let k = 0; k < 13; k++) {
        const u = noise(key * 18 + k);
        const skew = ((noise(key * 77 + k) - 0.5) * 8) / n;
        const v = y - (1 - u) * length * 0.86 + 0.032 * (noise(k * 11 + key) - 0.5);
        const dart = blade(skew, 0.52 + 0.52 * u, v, 0.16 + 0.82 * noise(key * 7 + k));
        const root = blade(
          skew * 0.65,
          0.32 + 0.5 * u,
          v - length * (0.17 + 0.3 * noise(key + k + 1)),
          0,
        );
        const edge = blade(skew + 0.62 / n, 0.5 + 0.47 * u, v - 0.008, 0);
        flecks.push([root, dart, edge]);
      }
      tier.push({ a, polygons, flecks });
    }
    foliage.unshift(tier);
  }

  const foliagePalette = [
    '#071e30',
    '#0e2e3f',
    '#173f50',
    '#1e5165',
    '#296477',
    '#37768b',
    '#5492a3',
    '#74adbf',
    '#aed4dc',
    '#f3faff',
  ];
  function boughs(amount) {
    if (amount < 0.01) return;
    const s = sin(turn),
      c = cos(turn);
    function vertex(p) {
      const z = p.c * c - p.s * s;
      const x = (p.s * c + p.c * s) / (1 - 0.13 * z);
      context.lineTo(cx + radius * x, top + span * (p.y + 0.076 * z));
    }
    function facet(pts, color, opacity) {
      context.beginPath();
      for (const point of pts) vertex(point);
      context.closePath();
      context.fillStyle = foliagePalette[color];
      context.globalAlpha = amount * opacity;
      context.fill();
    }
    for (const tier of foliage) {
      for (const bough of tier) bough.depth = cos(bough.a + turn);
      tier.sort((a, b) => a.depth - b.depth);
      for (const { a, polygons, flecks, depth } of tier) {
        const lit = clamp(0.23 + 0.46 * depth - 0.34 * sin(a + turn));
        const pale = 1 + Math.floor(lit * 3);
        facet(polygons[0], pale, 0.76);
        facet(polygons[1], pale - 1, 0.77);
        for (let k = 0; k < flecks.length; k++) {
          const f = flecks[k],
            v = f[1].light;
          facet(f, k % 4 === 1 ? pale - 1 : Math.floor(1 + lit * 3 + v * v * 5), 0.33 + 0.36 * v);
        }
      }
    }
    context.globalAlpha = 1;
  }

  function projector(opacity) {
    context.globalCompositeOperation = 'lighter';
    const y = tip - (portrait.matches ? spread * (tip - h * 0.15) : 0);
    warm(cx, y, span * 0.23, opacity * (0.42 + 0.08 * sin(clock * 1.8)));
    warm(cx, y, span * 0.06, opacity * 0.7);
    context.save();
    context.translate(cx, foot);
    context.scale(1, 0.084);
    glow(0, 0, radius * 1.47, 0.85 * opacity);
    warm(0, -radius * 0.04, radius * 0.64, 0.43 * opacity);
    context.restore();
    for (let i = 0; i < 6; i++)
      glow(cx, foot - i * span * 0.15, radius * (0.94 - 0.08 * i), opacity * 0.105);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }
  function position(item, dt, burst) {
    const { level, distance, seed, outer, index } = item;
    const arrive = assembling ? 1 - ease(clamp((clock - level * 0.31 - seed * 0.13) / 1.12)) : 0;
    const a = item.azimuth + turn - arrive * (0.68 + level * 0.9);
    const folded = read.has(item.record.id);
    const front = cos(a);
    const r = distance * (1 + arrive * 0.27);
    const z = front * r;
    let depth = z;
    let x = sin(a) * r;
    let y = level + z * 0.076 + sin(orbitTime * 1.36 + index) * 0.004 + arrive * 0.08 * sin(index);
    let weight = outer ? 1 : 0;
    let tilt = 0.19 * sin(a * 2 + index) + 0.14 * cos(a + index * 11) + 0.04 * sin(clock * 1.7 + index);
    let face = 0.62 + 0.38 * abs(front);
    let light = 0.65 + 0.41 * front - 0.13 * sin(a);
    if (spread > 0) {
      const path = index / count;
      const angle = path * 4.45 * tau + turn * 1.37 + orbitTime * 0.12;
      const orbit = cos(angle);
      const reach = 0.7 + 0.26 * sin(path * 5 + 0.2);
      const room = portrait.matches ? w * 0.366 : min(w * 0.249, h * 0.64);
      depth = mix(z, orbit * reach, spread);
      x = mix(x, (sin(angle) * room * reach) / radius, spread);
      y = mix(
        y,
        0.049 + path * 0.93 + 0.087 * orbit + 0.032 * sin(index * 12 + orbitTime * 0.65),
        spread,
      );
      weight = mix(weight, index % 13 === 0 ? 1 : 0, spread);
      tilt = mix(tilt, -0.29 * sin(angle) + 0.25 * sin(index * 0.28 + clock * 0.37), spread);
      face = mix(face, 0.59 + 0.41 * abs(orbit), spread);
      light = mix(light, 0.57 + 0.49 * orbit, spread);
    }
    const nearby = outer || item === lastReturned;
    const picked = item === hover || (!drag?.moved && item === drag?.item);
    item.lift = mix(item.lift, picked ? 1 : 0, still.matches ? 1 : 1 - Math.exp(-dt * 15));
    const lift = item.lift;
    const perspective = 1 / (1 - depth * 0.13);
    const width = mix(
      0.02 + 0.034 * seed,
      (0.145 + 0.067 * level + 0.02 * seed) * (1 + spread * 0.21),
      weight,
    );
    const scale = mix(
      radius * width * perspective * (outer ? 0.71 + 0.29 * clamp(front + spread) : 1),
      max(48, min(105, radius * 0.45)),
      lift,
    );
    const release = burst * (0.5 + seed * 0.8);
    item.x = cx + radius * x * perspective + release * (x < 0 ? -1 : 1) * w * (0.35 + level * 0.21);
    item.y = top + y * span - lift * scale * 0.22 + release * h * (sin(index) * 0.31 - 0.15);
    if (portrait.matches) {
      item.y -= spread * (1 - y) * (tip - h * 0.15);
      // Bend the lower helix away from the portrait, including on wide tablets.
      if (x < 0) item.x += spread * clamp((y - 0.38) * 3) * 0.49 * radius * -x * perspective;
    }
    item.z = depth + lift * 4 + weight * 0.23;
    item.angle = tilt * (1 - lift * 0.86) + release * 4 * sin(index);
    item.width = scale * mix(face, 1, lift);
    item.height = scale * 0.55;
    item.shade = Math.round(8 * clamp(light + lift));
    const brightness = nearby ? 1 : 0.58 + 0.42 * seed;
    const edge = mix(front, depth, spread);
    item.opacity = mix(brightness * (0.18 + 0.82 * clamp((edge + 0.27) * 1.7)), 1, lift);
    item.weight = max(lift, weight, folded && item === lastReturned ? 1 : 0);
    if (item === lastReturned && folded) {
      item.width = max(item.width, radius * 0.21);
      item.height = item.width * 0.66;
    }
    item.far = edge < -0.18 && lift < 0.01;
    item.folded = folded;
  }
  function paintPaper(item, x, y, width, height, angle, shade, isBird) {
    const image =
      isBird && crane.naturalWidth
        ? crane
        : width > 120 && shade === 8
          ? fullSize[item.kind]
          : textures[item.kind][shade];
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    if (isBird) {
      height = width * 0.67;
      context.globalAlpha *= 0.58 + 0.052 * shade;
    } else {
      context.fillStyle = 'rgba(2,14,28,.46)';
      context.fillRect(-width * 0.49, -height * 0.46, width, height * 0.985);
    }
    context.drawImage(image, -width / 2, -height / 2, width, height);
    context.restore();
  }
  function drawPapers(dt, burst, strand) {
    for (const item of pieces) position(item, dt, burst);
    order.sort((a, b) => a.z - b.z);
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 0) lights(false, strand);
      if (pass === 1) boughs(strand);
      if (pass === 1) lights(true, strand);
      for (const item of order) {
        if (item === flight?.item || item.far !== (pass === 0)) continue;
        const { x, y, width, height, lift, weight, angle, shade, folded } = item;
        let alpha = item.opacity * (1 - burst * 0.95);
        if (weight < 0.05) {
          // A folded note in the distance reads as a single fleck of light.
          const twinkle = 0.58 + 0.42 * sin(clock * 1.8 + item.index);
          const size = max(1.1, width * (0.28 + spread * 0.22));
          context.globalCompositeOperation = 'lighter';
          const lamp = item.seed > 0.34 ? warm : glow;
          lamp(x, y, size * 4.5, alpha * (0.72 + 0.27 * twinkle));
          context.globalCompositeOperation = 'source-over';
          context.globalAlpha = alpha;
          if (folded) paintPaper(item, x, y, width * 1.5, height, angle, shade, true);
          else if (spread > 0.4) paintPaper(item, x, y, width, height, angle, shade, false);
          else {
            context.fillStyle = item.seed > 0.34 ? '#ffdf9a' : '#d0eeff';
            context.beginPath();
            context.arc(x, y, size * (0.36 + 0.21 * twinkle), 0, tau);
            context.fill();
          }
        } else {
          if (lift > 0.025) warm(x, y, width * 1.12, lift * 0.72);
          context.globalAlpha = alpha;
          paintPaper(item, x, y, width, height, angle, shade, folded);
        }
      }
    }
    context.globalAlpha = 1;
  }

  function lights(front, opacity) {
    if (opacity < 0.01) return;
    context.globalCompositeOperation = 'lighter';
    const samples = 640;
    context.beginPath();
    let connected = false;
    for (let i = 0; i <= samples; i++) {
      const v = i / samples,
        a = angleAt(v) + turn;
      const r = rim(v);
      const z = cos(a) * r;
      if (z >= 0 !== front) {
        connected = false;
        continue;
      }
      const x = cx + (radius * sin(a) * r) / (1 - 0.13 * z);
      const y = top + span * (pitch(v) + 0.076 * z);
      if (connected) context.lineTo(x, y);
      else context.moveTo(x, y);
      connected = true;
      const pulse = 0.7 + 0.28 * sin(i * 0.13 - clock * 2.1);
      const intensity = opacity * pulse * (front ? 0.95 : 0.28);
      const size = span * (0.004 + v * 0.0045);
      if (i % 4 === 0) {
        warm(x, y, size * 4.2, intensity * 0.96);
        warm(x, y, size * 1.32, intensity);
        if (i % 12 === 0) warm(x, y, size * 2.5, intensity * 0.83);
      }
      const d = sin(i * 3.21) * size * 2.8;
      warm(x + d, y + cos(i * 2.33) * size * 3, size * 0.71, intensity * 0.75);
    }
    context.lineWidth = max(0.6, span * 0.0016);
    context.globalAlpha = opacity * (front ? 0.62 : 0.17);
    context.strokeStyle = '#fbc37c';
    context.stroke();
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }
  function motes(opacity) {
    if (opacity < 0.01) return;
    context.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 540; i++) {
      const [a, b, s] = dust[i];
      const t = (a + clock * 0.022) % 1;
      const angle = turn + tau * (t * 2.14 + b * 0.42) + clock * 0.22;
      const r = radius * (0.08 + 1.18 * t) * (1 + spread * 0.35);
      const x = cx + sin(angle) * r;
      const y = top + span * (t + cos(angle) * 0.08 + (s - 0.5) * 0.105);
      const alpha = opacity * sin(t * Math.PI) * (0.5 + 0.35 * sin(clock * 2 + 13 * i));
      if (i % 26 === 0) glint(x, y, span * (0.004 + 0.009 * s), alpha);
      else (i % 4 === 1 ? warm : glow)(x, y, 1.9 + 4.2 * s, alpha * 0.83);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }
  function send(item) {
    if (suspended || (flight && !flight.returning)) return;
    assembling = false;
    hover = null;
    accent('open');
    if (still.matches) {
      refresh();
      open(item.record);
      return;
    }
    flight = {
      item,
      start: performance.now(),
      returning: false,
      x: item.x,
      y: item.y,
      angle: item.angle,
      width: item.width,
    };
    stage.classList.add('choosing');
    refresh();
  }
  // Lift the actual flap before drawing the addressed insert. The hidden
  // half of the paper stays behind the pocket until the letter slides out.
  function unseal(item, x, y, width, angle, p) {
    const c = context,
      H = 0.55 * width,
      fold = H * 0.605;
    const flap = ease(clamp(p / 0.36));
    const pull = ease(clamp((p - 0.22) / 0.55));
    const face = fullSize[item.kind];
    c.save();
    c.translate(x, y + H * (flap * 0.19 + pull * 0.21));
    c.rotate(angle);
    c.translate(-width / 2, -H / 2);
    c.fillStyle = '#71665c';
    c.fillRect(0, 0, width, H);
    function lid() {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(width, 0);
      c.lineTo(width * 0.5, fold);
      c.closePath();
      c.clip();
    }
    function cover() {
      c.save();
      c.scale(1, cos(Math.PI * flap));
      lid();
      if (flap > 0.5) {
        c.fillStyle = item.kind === 3 ? '#9e3e35' : '#d4cbb7';
        c.fillRect(0, 0, width, H);
      } else c.drawImage(face, 0, 0, width, H);
      c.restore();
    }
    if (flap > 0.5) cover();
    c.save();
    c.scale(width / 640, width / 640);
    c.translate(23, -pull * 235);
    c.fillStyle = '#faf8ef';
    c.fillRect(0, 0, 594, Math.min(475, 311 + pull * 235));
    c.fillStyle = '#19232b';
    c.font = 'bold 22px Barlow, sans-serif';
    c.fillText('RHODES ISLAND', 39, 48);
    c.fillRect(39, 65, 381, 1);
    c.font = 'bold 39px "PingFang SC", sans-serif';
    c.fillText('致  博士', 39, 132);
    c.font = '600 33px Barlow, sans-serif';
    c.fillStyle = '#51616c';
    c.fillText(item.record.alias.toUpperCase(), 39, 187, 496);
    if (stamp.naturalWidth) {
      c.translate(506, 79);
      c.rotate(-0.19);
      c.drawImage(stamp, -49, -49, 98, 98);
    }
    c.restore();
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(width * 0.5, fold);
    c.lineTo(width, 0);
    c.lineTo(width, H);
    c.lineTo(0, H);
    c.clip();
    c.drawImage(face, 0, 0, width, H);
    c.restore();
    if (flap <= 0.5) cover();
    c.restore();
  }
  function animateLetter(p) {
    const { item, returning } = flight;
    const bird = returning || read.has(item.record.id);
    const v = ease(returning ? p : min(1, p * 2.5));
    const base = min(w * 0.75, h * 0.47);
    const fly = returning ? 1 - v : v;
    const x =
      mix(returning ? item.x : flight.x, w * 0.5, fly) +
      sin(v * Math.PI) * w * (returning ? 0.14 : -0.04);
    const y =
      mix(returning ? item.y : flight.y, h * 0.48, fly) - sin(v * Math.PI) * h * (returning ? 0.27 : 0.1);
    const width = mix(returning ? item.width : flight.width, base * (bird ? 0.71 : 1), fly);
    const angle = mix(returning ? item.angle : flight.angle, 0, fly) + sin(v * Math.PI) * 0.27;
    context.globalCompositeOperation = 'lighter';
    warm(x, y, width * 1.1, 0.38);
    for (let i = 0; i < 72; i++) {
      const [u, a, r] = dust[i];
      const orbit = width * (0.38 + u * 0.63) * sin(Math.PI * v);
      (i % 8 === 1 ? glint : warm)(
        x + orbit * cos(a * tau + v * 3),
        y + orbit * sin(a * tau + v * 3),
        2 + 8 * r,
        sin(Math.PI * v) * r,
      );
    }
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    if (!bird && p > 0.36) unseal(item, x, y, width, angle, (p - 0.36) / 0.64);
    else paintPaper(item, x, y, width, width * 0.55, angle, 8, bird);
  }
  function draw(now) {
    if (suspended || document.hidden) return;
    const pick = drag ? (drag.moved ? null : drag.item) : hover;
    const caption = pick
      ? pick.record.name + '  ·  致博士'
      : read.size === count
        ? '点选纸鹤重读'
        : expanded
          ? '点选来信，轻触星芒收拢'
          : '左右拖动，点一封信拆开';
    if (hint.textContent !== caption) hint.textContent = caption;
    const seconds = last ? min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!still.matches) clock += seconds;
    if (still.matches || clock >= 1.56) assembling = false;
    if (!drag && !hover && !flight && !still.matches) {
      orbitTime += seconds;
      turn += seconds * (velocity + 0.065);
      velocity *= Math.exp(-seconds * 3.6);
    }
    const target = expanded ? 1 : 0;
    spread = still.matches ? target : mix(spread, target, 1 - Math.exp(-seconds * 4.7));
    if (abs(spread - target) < 0.001) spread = target;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, w, h);
    const duration = flight && (flight.returning || read.has(flight.item.record.id)) ? 930 : 1300;
    const progress = flight ? clamp((now - flight.start) / duration) : 0;
    const burst = flight ? ease(flight.returning ? 1 - progress : min(1, progress * 1.65)) : 0;
    cx = mix(axis, w * (portrait.matches ? 0.5 : 0.693), spread);
    snowfall();
    projector(1 - burst);
    const strand = (1 - spread) * (1 - burst) * (assembling ? ease(clamp(clock / 1.3)) : 1);
    drawPapers(seconds, burst, strand);
    motes(1 - burst);
    if (flight) {
      animateLetter(progress);
      if (progress >= 1 || still.matches) {
        const { item, returning } = flight;
        flight = null;
        stage.classList.remove('choosing');
        if (!returning) open(item.record);
        else if (still.matches) refresh();
      }
    }
    if (!suspended && !still.matches) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    if (w && !suspended && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function hit(x, y) {
    const bounds = canvas.getBoundingClientRect();
    x -= bounds.left;
    y -= bounds.top;
    let nearest = null,
      distance = portrait.matches ? 25 : 21;
    for (let i = order.length - 1; i >= 0; i--) {
      const item = order[i];
      if (item.far || item.opacity < 0.16) continue;
      const dx = x - item.x,
        dy = y - item.y;
      const u = dx * cos(item.angle) + dy * sin(item.angle);
      const v = dy * cos(item.angle) - dx * sin(item.angle);
      const gap = Math.hypot(max(0, abs(u) - item.width * 0.5), max(0, abs(v) - item.height * 0.5));
      if (gap === 0 && item.weight > 0.3) return item;
      const error = gap + (item.weight > 0.3 ? 0 : 7);
      if (error < distance && item.z >= 0) {
        nearest = item;
        distance = error;
      }
    }
    return nearest;
  }
  // Lift changes the projected hit box. Preserve the user's intent at the
  // original pointer position while the chosen letter rises above its wire.
  let anchorX = 0,
    anchorY = 0;
  function atPointer(e) {
    if (e.pointerType === 'mouse' && hover && Math.hypot(e.clientX - anchorX, e.clientY - anchorY) < 7)
      return hover;
    anchorX = e.clientX;
    anchorY = e.clientY;
    return hit(anchorX, anchorY);
  }
  canvas.onpointerdown = (e) => {
    if (flight || drag || e.button !== 0) return;
    assembling = false;
    tapped = null;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: turn,
      last: e.timeStamp,
      moved: false,
      item: atPointer(e),
    };
    velocity = 0;
    refresh();
  };
  canvas.onpointermove = (e) => {
    if (flight) return;
    if (!drag) {
      if (e.pointerType === 'touch') return;
      hover = atPointer(e);
      canvas.style.cursor = hover ? 'pointer' : 'grab';
    } else if (e.pointerId === drag.id) {
      const dx = e.clientX - drag.x;
      if (Math.hypot(dx, e.clientY - drag.y) > 6) drag.moved = true;
      if (drag.moved) {
        hover = null;
        canvas.style.cursor = 'grabbing';
        const next = drag.start + dx / radius;
        velocity = max(-5, min(5, ((next - turn) * 1000) / max(8, e.timeStamp - drag.last)));
        drag.last = e.timeStamp;
        turn = next;
      }
    }
    if (still.matches) refresh();
  };
  canvas.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const selected = drag;
    drag = null;
    canvas.style.cursor = 'grab';
    if (e.timeStamp - selected.last > 90) velocity = 0;
    tapped = selected.moved ? null : selected.item;
  };
  // Touch produces a compatibility click after pointerup. Wait for it before
  // mounting the dialog so it cannot accidentally activate the zoom button.
  canvas.onclick = (e) => {
    if (tapped) send(tapped);
    else if (e.detail === 0) surprise();
    tapped = null;
  };
  canvas.onpointercancel = canvas.onlostpointercapture = () => {
    if (drag) {
      drag = null;
      hover = null;
    }
  };
  canvas.onpointerleave = () => {
    hover = null;
    if (still.matches) refresh();
  };
  function surprise() {
    const unread = order.filter((item) => !read.has(item.record.id));
    const pool = unread.length ? unread : order;
    send(pool[Math.floor(Math.random() * pool.length)]);
  }
  canvas.onkeydown = (e) => {
    if (flight) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      turn += e.key === 'ArrowLeft' ? -0.26 : 0.26;
      hover = null;
      refresh();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      send(order.at(-1));
    }
  };
  star.onclick = wander.onclick = () => {
    if (flight && !flight.returning) return;
    if (flight) {
      flight = null;
      stage.classList.remove('choosing');
    }
    hover = null;
    assembling = false;
    expanded = !expanded;
    stage.classList.toggle('flying', expanded);
    wander.querySelector('span').textContent = expanded ? '收拢来信' : '放飞来信';
    star.title = expanded ? '聚成圣诞树' : '放飞全部来信';
    star.setAttribute('aria-label', star.title);
    star.setAttribute('aria-pressed', String(expanded));

    accent('turn');
    refresh();
  };
  new ResizeObserver(size).observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  still.addEventListener('change', refresh);
  size();
  return {
    surprise,
    busy: () => Boolean(flight),
    pause() {
      if (flight) {
        flight = null;
        stage.classList.remove('choosing');
      }
      assembling = false;
      suspended = true;
      hover = drag = null;
      for (const item of pieces) item.lift = 0;
      cancelAnimationFrame(frame);
    },
    resume(record) {
      suspended = false;
      if (record && !still.matches) {
        const item = pieces.find((piece) => piece.record === record);
        turn = expanded
          ? -((item.index / pieces.length) * 4.45 * tau + orbitTime * 0.12) / 1.37
          : -item.azimuth;
        lastReturned = item;
        velocity = 0;
        flight = { item, start: performance.now(), returning: true };
        stage.classList.add('choosing');
        accent('return');
      }
      refresh();
    },
  };
}
