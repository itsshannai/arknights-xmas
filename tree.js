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
    last = 0,
    frame;
  let hover = null,
    drag = null,
    flight = null,
    spread = 0,
    expanded = false;
  let suspended = false,
    assembling = true;
  let tapped = null;
  const pieces = [];
  const order = [];
  const textures = [];
  const fullSize = [];
  const dust = Array.from({ length: 580 }, (_, i) => [noise(i), noise(i + 111), noise(i + 333)]);
  const crane = new Image();
  crane.src = 'assets/theatre/crane.webp';

  // Integrate the radius along the spiral. Equal lengths of paper occupy
  // progressively shorter angles as the circumference grows.
  const turns = 5.7;
  // Ease the final revolution into the deck’s projected landing ring.
  const rim = (v) => 0.095 + 0.88 * Math.min(1, v * 1.15);
  const pitch = (v) => 0.041 + 0.86 * Math.min(1, v * 1.17);
  const angleAt = (v) => v * tau * turns - 1.08;
  function makeCourse(count, course) {
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const v = (Math.sqrt(0.095 ** 2 + u * (0.975 ** 2 - 0.095 ** 2)) - 0.095) / 0.88;
      const index = pieces.length;
      const seed = noise(index);
      const surface = course === 3;
      const outer = course === 4;
      let kind = 2;
      if (course === 0) kind = i % 5 === 0 ? 1 : 2;
      if (course === 1) kind = i % 4 === 0 ? 3 : 2;
      if (course === 2) kind = i % 6 === 0 ? 1 : 2;
      if (surface) kind = i % 11 === 2 ? 3 : i % 4 === 0 ? 1 : 0;
      if (outer) kind = i % 3 === 0 ? 3 : 0;
      const item = {
        record: records[index],
        index,
        course,
        seed,
        kind,
        outer,
        azimuth: angleAt(v),
        level: pitch(v),
        distance: rim(v),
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
  }
  const courses = [96, 100, 108, 119];
  courses.forEach(makeCourse);
  makeCourse(records.length - pieces.length, 4);
  const particle = document.createElement('canvas');
  particle.width = particle.height = 64;
  const brush = particle.getContext('2d');
  const halo = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.09, '#b1f6ff');
  halo.addColorStop(0.32, '#58cbff65');
  halo.addColorStop(1, '#149cff00');
  brush.fillStyle = halo;
  brush.fillRect(0, 0, 64, 64);

  // Draw folded internal post in normalized print coordinates. Downsample
  // and shade the paper stocks once so the same artwork can fill the screen.
  function envelope(kind) {
    const stock = [
      ['#f8fdff', '#b0c2d0', '#203142', '#d53732'],
      ['#c3e4f1', '#7fa2b9', '#1a3d57', '#1285bd'],
      ['#395b78', '#0e263c', '#ddefff', '#21bcf5'],
      ['#df473d', '#881529', '#fff4ef', '#ffe5c2'],
    ];
    const [paper, crease, ink, tape] = stock[kind];
    const tile = document.createElement('canvas');
    tile.width = 640;
    tile.height = 352;
    const c = tile.getContext('2d');
    function shape(color, points) {
      c.fillStyle = color;
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.closePath();
      c.fill();
    }
    c.fillStyle = crease;
    c.fillRect(0, 0, 640, 352);
    shape(paper, [
      [0, 352],
      [316, 95],
      [640, 352],
    ]);
    const fold = c.createLinearGradient(0, 0, 0, 195);
    fold.addColorStop(0, paper);
    fold.addColorStop(1, crease);
    shape('#061b314f', [
      [0, 0],
      [640, 0],
      [640, 42],
      [320, 237],
      [0, 42],
    ]);
    shape(fold, [
      [0, 0],
      [640, 0],
      [640, 34],
      [320, 219],
      [0, 34],
    ]);
    shape(paper, [
      [0, 24],
      [320, 205],
      [640, 24],
      [640, 33],
      [320, 217],
      [0, 33],
    ]);
    c.fillStyle = tape;
    c.fillRect(295, 147, 50, 112);
    c.fillStyle = ink;
    c.fillRect(28, 311, 202, 3);
    for (let i = 0; i < 11; i++) c.fillRect(28 + 9 * i, 284, 2 + (i % 4), 21);
    for (let i = 0; i < 7; i++)
      shape(tape, [
        [474 + i * 20, 317],
        [483 + i * 20, 300],
        [493 + i * 20, 300],
        [484 + i * 20, 317],
      ]);
    c.fillStyle = ink;
    c.font = 'bold 14px sans-serif';
    c.fillText('RHODES ISLAND', 28, 42);
    c.fillText('12 / 24', 559, 42);
    shape(ink, [
      [320, 48],
      [362, 122],
      [333, 122],
      [330, 101],
      [334, 98],
      [334, 84],
      [327, 84],
      [327, 89],
      [323, 89],
      [323, 84],
      [317, 84],
      [317, 89],
      [313, 89],
      [313, 84],
      [306, 84],
      [306, 98],
      [310, 101],
      [307, 122],
      [278, 122],
    ]);
    c.strokeStyle = '#d7f7ff80';
    c.lineWidth = 3;
    c.strokeRect(1, 1, 638, 350);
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
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    ratio = min(devicePixelRatio, 2, Math.sqrt(3500000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const style = getComputedStyle(stage);
    axis = (w * parseFloat(style.getPropertyValue('--axis'))) / 100;
    tip = (h * parseFloat(style.getPropertyValue('--tip'))) / 100;
    foot = (h * parseFloat(style.getPropertyValue('--foot'))) / 100;
    top = tip + star.offsetWidth * 0.47;
    span = (foot - top) * 0.89;
    radius = min(span * 0.59, (w - axis) * 0.855);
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
  function projector(opacity) {
    context.globalCompositeOperation = 'lighter';
    glow(
      cx,
      tip - (portrait.matches ? spread * h * 0.135 : 0),
      span * 0.33,
      0.42 + 0.12 * sin(clock * 2.3),
    );
    context.save();
    context.translate(cx, foot);
    context.scale(1, 0.081);
    glow(0, 0, radius * 1.5, 0.9 * opacity);
    for (let i = 0; i < 2; i++) {
      const r = radius * (0.87 + i * 0.15);
      context.lineWidth = 2;
      context.strokeStyle = '#6ee6ff';
      context.globalAlpha = opacity * (0.29 + i * 0.1);
      context.setLineDash(i === 1 ? [3, 11] : []);
      context.beginPath();
      context.arc(0, 0, r, clock * 0.3 + i, clock * 0.3 + i + tau * 0.84);
      context.stroke();
    }
    context.restore();
    for (let i = 0; i < 8; i++) {
      const p = (clock * 0.12 + i / 8) % 1;
      glow(cx + radius * 0.032 * sin(i), mix(foot, tip, p), radius * 0.55, 0.24 * opacity);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }
  function position(item, dt, burst) {
    const { level, distance, seed, outer, index } = item;
    // Settle the higher loops first. Input immediately takes over the rotation.
    const arrive = assembling ? 1 - ease(clamp((clock - level * 0.31 - seed * 0.13) / 1.12)) : 0;
    const angle = item.azimuth + turn - arrive * (0.62 + level * 0.9);
    const side = sin(angle),
      front = cos(angle);
    const topEdge = item.course - 1.5;
    const folded = read.has(item.record.id);
    const ring = distance * (outer || folded ? 1.018 : 0.846 + 0.068 * topEdge) * (1 + arrive * 0.29);
    const bob = sin(clock * 1.1 + index) * 0.003 + sin(3 * angle + clock * 0.5) * 0.007;
    const z = front * ring;
    let depth = z;
    let x = side * ring;
    let y = level + topEdge * 0.029 + bob + z * 0.081 + arrive * 0.075 * sin(index);
    const leaf = 0.68 + 0.32 * level + seed * 0.09;
    let width = (outer ? 0.3 : 0.207) * leaf;
    let tilt =
      arrive * 0.45 * cos(index) +
      Math.atan2(0.047 * front - 0.15 * side * ring, ring * 0.8 + 0.03) +
      0.06 * sin(index * 83 + clock * 0.6);
    let face = 0.1 + 0.9 * abs(front);
    let light =
      0.23 + 0.56 * front + 0.12 * sin(index * 11) + 0.16 * sin(angle * 2 - level * 30) + 0.07 * topEdge;
    if (outer || folded) {
      y -= outer ? 0.048 : 0;
      if (folded) width = 0.25 * leaf;
      tilt = -0.24 * sin(angle * 2) + 0.19 * cos(index);
      face = 0.05 + 0.95 * abs(front);
      light += 0.26;
    }

    // In the second formation the same pieces orbit along a wide rising helix.
    if (spread > 0) {
      const path = index / pieces.length;
      const a = path * 4.35 * tau + turn * 1.37 + clock * 0.13;
      const orbit = cos(a);
      const reach = 0.78 + 0.19 * sin(path * 7 + 0.83);
      const room = portrait.matches ? w * 0.39 : min(w * 0.367, h * 0.68);
      depth = mix(z, orbit * reach, spread);
      x = mix(x, (sin(a) * room * reach) / radius, spread);
      y = mix(y, 0.05 + path * 0.91 + 0.135 * orbit + 0.032 * sin(index * 12 + clock * 0.65), spread);
      width = mix(width, (index % 6 === 0 ? 0.33 : 0.116) * (0.58 + 0.64 * clamp(orbit)), spread);
      tilt = mix(tilt, -0.52 * sin(a) + 0.37 * sin(index * 0.28 + clock * 0.37), spread);
      face = mix(face, 0.34 + 0.66 * abs(orbit), spread);
      light = mix(light, 0.35 + 0.58 * orbit + 0.09 * sin(index), spread);
      if (index % 6 === 0) depth += spread * 0.065;
      if (folded) {
        width = mix(width, 0.33 * (0.66 + 0.44 * clamp(orbit)), spread);
        depth += spread * 0.15 * clamp(orbit);
      }
    }
    item.lift = mix(item.lift, hover === item ? 1 : 0, still.matches ? 1 : 1 - Math.exp(-dt * 12));
    const lift = item.lift;
    const perspective = 1 / (1 - depth * 0.13);
    const scale = radius * width * perspective * (1 + lift * 0.8);
    if (folded) depth += clamp(front) * 0.14 * (1 - spread);
    const release = burst * (0.55 + seed * 0.83);
    item.x = cx + radius * x * perspective + release * (x < 0 ? -1 : 1) * w * (0.35 + level * 0.21);
    item.y = top + y * span - lift * scale * 0.25 + release * h * (sin(index) * 0.31 - 0.15);
    if (portrait.matches) item.y -= spread * (1 - y) * h * 0.135;
    item.z = depth + lift * 3;
    item.angle = tilt * (1 - lift * 0.8) + release * 5 * sin(index);
    item.width = scale * mix(face, 1, lift);
    item.height = scale * 0.55 * (0.48 + 0.52 * mix(face, 1, lift));
    const recess = (outer || folded ? 0 : 0.12 + 0.1 * (1 - front)) * (1 - spread);
    item.shade = Math.round(8 * clamp(light + lift + (outer ? 0.1 : 0) - recess));
    item.opacity = mix(0.28 + 0.72 * clamp((front + 0.83) * 1.9), 1, Math.max(spread, lift));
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
  function drawPapers(dt, burst) {
    for (const item of pieces) position(item, dt, burst);
    order.sort((a, b) => a.z - b.z);
    for (const item of order) {
      if (item === flight?.item) continue;
      context.globalAlpha = item.opacity * (1 - burst * 0.92);
      if (item.lift > 0.05) {
        glow(item.x, item.y, item.width * 1.05, item.lift * 0.87);
        context.globalAlpha = 1;
      }
      paintPaper(
        item,
        item.x,
        item.y,
        item.width,
        item.height,
        item.angle,
        item.shade,
        read.has(item.record.id),
      );
    }
    context.globalAlpha = 1;
  }
  // Draw successive visible arcs as one path, with traveling highlights.
  function lights(front, opacity) {
    if (opacity < 0.01) return;
    context.globalCompositeOperation = 'lighter';
    context.beginPath();
    let connected = false;
    const samples = 680;
    for (let i = 0; i <= samples; i++) {
      const v = i / samples;
      const a = angleAt(v) + turn;
      const reach = rim(v) * 1.025;
      const z = cos(a) * reach;
      if (z >= 0 !== front) {
        connected = false;
        continue;
      }
      const x = cx + (radius * sin(a) * reach) / (1 - 0.13 * z);
      const y = top + span * (pitch(v) + 0.075 + 0.081 * z + 0.007 * sin(a * 3 + clock * 0.5));
      if (connected) context.lineTo(x, y);
      else context.moveTo(x, y);
      connected = true;
      const pulse = 0.46 + 0.31 * sin(i * 0.086 - clock * 2.4);
      glow(x, y, i % 8 === 0 ? span * 0.028 : span * 0.006, opacity * pulse);
      const offset = sin(2.7 * i + clock) * span * 0.026;
      glow(x + offset, y + sin(i + clock * 0.7) * span * 0.038, span * 0.008, pulse * 0.68 * opacity);
    }
    context.globalAlpha = 0.78 * opacity;
    context.strokeStyle = '#a2ecff';
    context.lineWidth = 1.05;
    context.stroke();
    for (let i = 0; i < 32; i++) {
      const v = ((i + clock * 0.42) % 32) / 32;
      const a = angleAt(v) + turn;
      const r = rim(v) * 1.025;
      const z = cos(a) * r;
      if (z >= 0 !== front) continue;
      const x = cx + (radius * sin(a) * r) / (1 - 0.13 * z);
      const y = top + span * (pitch(v) + 0.075 + 0.081 * z + 0.007 * sin(a * 3 + clock * 0.5));
      glint(x, y, span * (0.017 + 0.012 * sin(i * 47 + clock * 2)), opacity);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }
  function motes(opacity) {
    if (opacity < 0.01) return;
    context.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 390; i++) {
      const [a, b, s] = dust[i];
      const t = (a + clock * 0.031) % 1;
      const angle = turn + tau * (t * 2.14 + b * 0.076) + clock * 0.31;
      const r = radius * (0.115 + 1.16 * t);
      const x = cx + sin(angle) * r;
      const y = top + span * (t + cos(angle) * 0.1 + (s - 0.5) * 0.093);
      const alpha = opacity * sin(t * Math.PI) * (0.61 + 0.38 * sin(clock * 2 + 13 * i));
      if (i % 26 === 0) glint(x, y, 4 + 6 * s, alpha);
      else glow(x, y, 1.5 + 4 * s, alpha * 0.83);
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
  function unseal(item, x, y, width, angle, progress) {
    const height = width * 0.55;
    const fold = height * 0.62;
    const image = fullSize[item.kind];
    context.save();
    context.translate(x, y + height * progress * 0.24);
    context.rotate(angle);
    context.translate(-width / 2, -height / 2);
    function flap() {
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(width, 0);
      context.lineTo(width * 0.5, fold);
      context.closePath();
      context.clip();
    }
    context.fillStyle = '#102030';
    context.fillRect(0, 0, width, height);
    context.save();
    context.scale(1, cos(Math.PI * progress));
    flap();
    context.drawImage(image, 0, 0, width, height);
    context.restore();
    context.fillStyle = '#e8f4fc';
    context.fillRect(
      width * 0.04,
      -height * 0.64 * progress,
      width * 0.92,
      height * (0.64 * progress + 0.8),
    );
    context.save();
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(width * 0.5, fold);
    context.lineTo(width, 0);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.clip();
    context.drawImage(image, 0, 0, width, height);
    context.restore();
    context.restore();
  }
  function animateLetter(p) {
    const { item, returning } = flight;
    const v = ease(returning ? p : min(1, p * 1.36));
    const bird = returning || read.has(item.record.id);
    const base = min(w * 0.67, h * 0.48);
    const fly = returning ? 1 - v : v;
    const x =
      mix(returning ? item.x : flight.x, w * 0.5, fly) +
      sin(v * Math.PI) * w * (returning ? 0.14 : -0.04);
    const y =
      mix(returning ? item.y : flight.y, h * 0.48, fly) - sin(v * Math.PI) * h * (returning ? 0.27 : 0.1);
    const width = mix(returning ? item.width : flight.width, base * (bird ? 0.78 : 1), fly);
    const angle = mix(returning ? item.angle : flight.angle, 0, fly) + sin(v * Math.PI) * 0.34;
    context.globalCompositeOperation = 'lighter';
    glow(x, y, width * 1.14, 0.85);
    for (let i = 0; i < 90; i++) {
      const [u, a, r] = dust[i];
      const orbit = width * (0.25 + u * 0.8) * sin(Math.PI * v);
      glint(
        x + orbit * cos(a * tau + v * 3),
        y + orbit * sin(a * tau + v * 3),
        2 + 5 * r,
        sin(Math.PI * v) * r,
      );
    }
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    if (!bird && p > 0.62) {
      unseal(item, x, y, width, angle, ease((p - 0.62) / 0.38));
    } else {
      paintPaper(item, x, y, width, width * 0.55, angle, 8, bird);
    }
    if (!returning && p > 0.79) {
      context.globalCompositeOperation = 'lighter';
      glow(x, y, width * 4 * (p - 0.79), clamp((p - 0.79) * 6));
      context.globalCompositeOperation = 'source-over';
      context.globalAlpha = 1;
    }
  }
  function draw(now) {
    if (suspended || document.hidden) return;
    const seconds = last ? min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!still.matches) clock += seconds;
    if (still.matches || clock >= 1.56) assembling = false;
    if (!drag && !hover && !flight && !still.matches) {
      turn += seconds * (velocity + 0.065);
      velocity *= Math.exp(-seconds * 3.6);
    }
    const target = expanded ? 1 : 0;
    spread = still.matches ? target : mix(spread, target, 1 - Math.exp(-seconds * 4.7));
    if (abs(spread - target) < 0.001) spread = target;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, w, h);
    const progress = flight ? clamp((now - flight.start) / (flight.returning ? 1130 : 1060)) : 0;
    const burst = flight ? ease(flight.returning ? 1 - progress : progress) : 0;
    cx = mix(axis, w * 0.5, spread);
    snowfall();
    projector(1 - burst);
    const strand = (1 - spread) * (1 - burst) * (assembling ? ease(clamp(clock / 1.3)) : 1);
    lights(false, strand);
    drawPapers(seconds, burst);
    lights(true, strand);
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
      distance = portrait.matches ? 20 : 13;
    for (let i = order.length - 1; i >= 0; i--) {
      const item = order[i];
      const dx = x - item.x,
        dy = y - item.y;
      const u = dx * cos(item.angle) + dy * sin(item.angle);
      const v = dy * cos(item.angle) - dx * sin(item.angle);
      const gap = Math.hypot(max(0, abs(u) - item.width * 0.5), max(0, abs(v) - item.height * 0.5));
      if (gap === 0) return item;
      if (gap < distance && item.z >= 0) {
        nearest = item;
        distance = gap;
      }
    }
    return nearest;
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
      item: hit(e.clientX, e.clientY),
    };
    velocity = 0;
  };
  canvas.onpointermove = (e) => {
    if (flight) return;
    if (!drag) {
      if (e.pointerType === 'touch') return;
      hover = hit(e.clientX, e.clientY);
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
    hint.textContent = expanded ? '点选来信 · 点击星芒收拢' : '拖动旋转 · 点选信封';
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
          ? -((item.index / pieces.length) * 4.35 * tau + clock * 0.13) / 1.37
          : -item.azimuth;
        velocity = 0;
        flight = { item, start: performance.now(), returning: true };
        stage.classList.add('choosing');
        accent('return');
      }
      refresh();
    },
  };
}
