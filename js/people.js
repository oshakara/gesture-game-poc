// Characters and poses shared by the left/right game and the mirror game.
//
// Art: images/people/<character id>_<pose base>.png for the front view and
// ..._<pose base>_back.png for the back view, e.g. kid_f_ea_flag_back.png.
// Every picture shows the character raising THEIR OWN RIGHT side: on the
// viewer's left in a front view, on the viewer's right in a back view. The
// "left" poses are the same picture flipped in the browser, so they need no art.
// Shipped art uses generated front/back portraits with a shared illustration rig.
// Optional full-pose PNGs take precedence; the original figure is the load fallback.

const PEOPLE_GROUPS = [
  { id: "ea", skin: "#f3cfa6", hair: "#2b2623" }, // East Asian
  { id: "sa", skin: "#c58c5c", hair: "#1f1a17" }, // South Asian
  { id: "af", skin: "#7b4b2a", hair: "#17120f" }, // Black
  { id: "eu", skin: "#fbe0cb", hair: "#b0743a" }, // White
];

const PEOPLE_TYPES = [
  { age: "kid",   gender: "m" },
  { age: "kid",   gender: "f" },
  { age: "adult", gender: "m" },
  { age: "adult", gender: "f" },
  { age: "elder", gender: "m" },
  { age: "elder", gender: "f" },
];

const SHIRT_COLORS = ["#42a5f5", "#ef5350", "#66bb6a", "#ffa726", "#ab47bc", "#26a69a"];

// 6 types x 4 groups = 24 characters.
const CHARACTERS = [];
PEOPLE_TYPES.forEach((type, t) => {
  PEOPLE_GROUPS.forEach((group, g) => {
    CHARACTERS.push({
      id: `${type.age}_${type.gender}_${group.id}`,
      age: type.age,
      gender: type.gender,
      skin: group.skin,
      hair: type.age === "elder" ? "#d5d5d5" : group.hair,
      shirt: SHIRT_COLORS[(t + g) % SHIRT_COLORS.length],
    });
  });
});

// Pose bases, as drawn: which of the character's own limbs are up.
const POSE_BASES = {
  flag:  { rightArm: true, flag: true },
  hand:  { rightArm: true },
  hands: { rightArm: true, leftArm: true },
  leg:   { rightLeg: true },
  same:  { rightArm: true, rightLeg: true },
  cross: { rightArm: true, leftLeg: true },
};

// A pose is a base, optionally flipped. R/L name the character's own side that is up;
// `side` is the hand holding the flag, for the left/right game.
const POSES = [
  { id: "flagR",  base: "flag",  flip: false, side: "right" },
  { id: "flagL",  base: "flag",  flip: true,  side: "left" },
  { id: "handR",  base: "hand",  flip: false },
  { id: "handL",  base: "hand",  flip: true },
  { id: "hands",  base: "hands", flip: false, symmetric: true },
  { id: "legR",   base: "leg",   flip: false },
  { id: "legL",   base: "leg",   flip: true },
  { id: "sameR",  base: "same",  flip: false }, // Right hand and right leg
  { id: "sameL",  base: "same",  flip: true },
  { id: "crossR", base: "cross", flip: false }, // Right hand and left leg
  { id: "crossL", base: "cross", flip: true },
];

// The same pose on the other side of the body. A symmetric pose stays the same
// pose, but its picture is still flipped so that details such as the badge move.
function mirrorPose(pose) {
  if (pose.symmetric) return { ...pose, flip: !pose.flip };
  return POSES.find(p => p.base === pose.base && p.flip !== pose.flip);
}

// ---------- Placeholder figure ----------

function figureSvg(ch, base, back) {
  const pose = POSE_BASES[base];
  const kid = ch.age === "kid";
  // Head radius/centre, shoulder, hip and foot heights, body width, limb scale.
  const G = kid
    ? { hr: 30, hy: 76, sy: 118, hip: 180, foot: 242, bw: 52, k: 0.85 }
    : { hr: 25, hy: 58, sy: 96,  hip: 174, foot: 248, bw: 58, k: 1 };
  const cx = 100, r = G.hr;
  // Which way the character's own right points on screen: left from the front, right from behind.
  const R = back ? 1 : -1;
  const parts = [];
  let flagHand = null;

  function leg(side, up) {
    const x = cx + side * 13;
    const d = up
      ? `M${x},${G.hip} L${x + side * 34},${G.hip + 8} L${x + side * 30},${G.hip + 46}`
      : `M${x},${G.hip} L${x},${G.foot - 8}`;
    const sx = up ? x + side * 33 : x + side * 4;
    const sy = up ? G.hip + 50 : G.foot - 4;
    return `<path d="${d}" fill="none" stroke="#546e7a" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>` +
           `<ellipse cx="${sx}" cy="${sy}" rx="12" ry="7" fill="#37474f"/>`;
  }
  function arm(side, up) {
    const x = cx + side * (G.bw / 2 - 5);
    const y = G.sy + 6;
    const ex = x + side * (up ? 26 : 17) * G.k;
    const ey = up ? G.sy - 46 * G.k : G.sy + 56 * G.k;
    if (up && side === R && pose.flag) flagHand = { x: ex, y: ey };
    return `<line x1="${x}" y1="${y}" x2="${ex}" y2="${ey}" stroke="${ch.skin}" stroke-width="13" stroke-linecap="round"/>` +
           `<circle cx="${ex}" cy="${ey}" r="8" fill="${ch.skin}"/>`;
  }

  const longHair = ch.gender === "f" && ch.age !== "elder"
    ? `<rect x="${cx - r - 3}" y="${G.hy - 8}" width="${r * 2 + 6}" height="${r + 26}" rx="14" fill="${ch.hair}"/>`
    : "";
  const bun = ch.gender === "f" && ch.age === "elder"
    ? `<circle cx="${cx}" cy="${G.hy - r - 6}" r="10" fill="${ch.hair}"/>`
    : "";
  const baldTop = ch.gender === "m" && ch.age === "elder";

  if (!back) parts.push(longHair); // From the front, long hair hangs behind the body
  parts.push(leg(R, pose.rightLeg), leg(-R, pose.leftLeg));
  parts.push(`<rect x="${cx - G.bw / 2}" y="${G.sy - 6}" width="${G.bw}" height="${G.hip - G.sy + 16}" rx="14" fill="${ch.shirt}"/>`);
  parts.push(arm(R, pose.rightArm), arm(-R, pose.leftArm));
  parts.push(`<circle cx="${cx}" cy="${G.hy}" r="${r}" fill="${ch.skin}"/>`, bun);

  if (back) {
    // The back of the head: hair all over, or a fringe round a bald top.
    parts.push(baldTop
      ? `<path d="M${cx - r},${G.hy - 2} Q${cx},${G.hy - 12} ${cx + r},${G.hy - 2} A${r},${r} 0 0 1 ${cx - r},${G.hy - 2} Z" fill="${ch.hair}"/>`
      : `<circle cx="${cx}" cy="${G.hy}" r="${r}" fill="${ch.hair}"/>`);
    parts.push(longHair);
  } else {
    // A badge on the character's left chest, so a flipped picture is recognisable.
    parts.push(`<circle cx="${cx + G.bw / 4}" cy="${G.sy + 16}" r="5" fill="#fff59d" stroke="#fbc02d" stroke-width="1.5"/>`);
    parts.push(baldTop
      ? `<circle cx="${cx - r + 2}" cy="${G.hy - 4}" r="8" fill="${ch.hair}"/><circle cx="${cx + r - 2}" cy="${G.hy - 4}" r="8" fill="${ch.hair}"/>`
      : `<path d="M${cx - r},${G.hy} A${r},${r} 0 0 1 ${cx + r},${G.hy} Q${cx + r * 0.6},${G.hy - r * 0.6} ${cx - r * 0.2},${G.hy - r * 0.55} Q${cx - r * 0.7},${G.hy - r * 0.5} ${cx - r},${G.hy} Z" fill="${ch.hair}"/>`);
    const ey = G.hy + r * 0.15;
    parts.push(`<circle cx="${cx - r * 0.36}" cy="${ey}" r="2.8" fill="#3e2723"/><circle cx="${cx + r * 0.36}" cy="${ey}" r="2.8" fill="#3e2723"/>`);
    if (ch.age === "elder") {
      parts.push(`<g fill="none" stroke="#5d4037" stroke-width="1.8"><circle cx="${cx - r * 0.36}" cy="${ey}" r="6.5"/><circle cx="${cx + r * 0.36}" cy="${ey}" r="6.5"/><line x1="${cx - r * 0.36 + 6.5}" y1="${ey}" x2="${cx + r * 0.36 - 6.5}" y2="${ey}"/></g>`);
    }
    parts.push(`<path d="M${cx - 8},${G.hy + r * 0.5} Q${cx},${G.hy + r * 0.5 + 8} ${cx + 8},${G.hy + r * 0.5}" fill="none" stroke="#3e2723" stroke-width="2.4" stroke-linecap="round"/>`);
  }

  if (flagHand) {
    const top = flagHand.y - 46, tip = flagHand.x + R * 36;
    parts.push(`<line x1="${flagHand.x}" y1="${flagHand.y + 10}" x2="${flagHand.x}" y2="${top}" stroke="#8d6e63" stroke-width="4" stroke-linecap="round"/>`);
    parts.push(`<path d="M${flagHand.x},${top} L${tip},${top + 3} L${tip},${top + 24} L${flagHand.x},${top + 24} Z" fill="#e53935" stroke="#b71c1c" stroke-width="1.5" stroke-linejoin="round"/>`);
  }

  return `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join("")}</svg>`;
}

// Match the soft, enclosed outlines and simple colour blocks of the gesture art.
// Generated front/back portraits share one registration point on a 200 × 260
// canvas. Limbs are drawn separately so the quiz's own-side rules cannot drift
// between generated images: the same geometry is reflected in every view.
const PORTRAIT_SHIRTS = {
  "#42a5f5": "#65b5df", "#ef5350": "#ed795e", "#66bb6a": "#8da85e",
  "#ffa726": "#f6b849", "#ab47bc": "#b98dc0", "#26a69a": "#70b4a0",
};
function portraitFigureSvg(ch, base, back, portrait) {
  const pose = POSE_BASES[base], R = back ? 1 : -1;
  const kid = ch.age === "kid";
  const G = kid
    ? { sy: 115, hip: 176, foot: 224, body: 54, head: [49, 26, 102, 94] }
    : { sy: 107, hip: 171, foot: 231, body: 60, head: [53, 23, 94, 88] };
  const ink = "#29363b", pants = "#4e7593", shirt = PORTRAIT_SHIRTS[ch.shirt] || ch.shirt;
  const skin = ch.skin === "#7b4b2a" ? "#9b6042" : ch.skin;
  const parts = [];
  const stroke = (d, colour, width) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const blob = (d, colour, width = 4.5) =>
    `<path d="${d}" fill="${colour}" stroke="${ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const edged = (d, colour, width) => stroke(d, ink, width + 8) + stroke(d, colour, width);
  const oval = (x, y, rx, ry, colour) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${colour}" stroke="${ink}" stroke-width="4.2"/>`;

  // Curved outlines and visibly separated feet preserve the lifted side at small sizes.
  function leg(side, up) {
    const x = 100 + side * 14, h = G.hip;
    const sx = (d) => x + side * d;
    if (up) {
      const d = `M${sx(-9)},${h} Q${sx(16)},${h-14} ${sx(31)},${h-12}
        Q${sx(38)},${h-11} ${sx(41)},${h+5} L${sx(48)},${h+15}
        Q${sx(42)},${h+26} ${sx(32)},${h+22} Q${sx(27)},${h+17} ${sx(24)},${h+9}
        Q${sx(10)},${h+18} ${sx(-7)},${h+18} Z`;
      return blob(d, pants) + oval(sx(42), h+20, 14, 9, "#efb96e");
    }
    const f=G.foot;
    const d = `M${sx(-10)},${h} Q${sx(-12)},${f-17} ${sx(-7)},${f-6}
      Q${sx(4)},${f+1} ${sx(15)},${f-7} Q${sx(14)},${f-25} ${sx(12)},${h} Z`;
    return blob(d, pants) + oval(sx(7), f, 15, 8, "#efb96e");
  }
  let flag = null;
  function arm(side, up) {
    const s = G.sy, x = 100 + side * (G.body/2-4);
    const ax = 100 + side * (up ? 61 : 47), ay = up ? s-33 : s+48;
    const ac = 100 + side * (up ? 56 : 40), cy = up ? s+3 : s+26;
    // The broad joined upper arm narrows toward the wrist and ends in a soft palm.
    const q = (d) => x+side*d;
    const t = (v) => ax+side*v;
    if (up && pose.flag && side === R) flag = { x: ax, y: ay, side };
    if (!up) {
      const limb = `M${q(-4)},${s+16}
        Q${q(4)},${s+14} ${q(12)},${s+24}
        Q${q(17)},${s+30} ${q(24)},${s+43}
        Q${q(28)},${s+54} ${q(21)},${s+58}
        Q${q(13)},${s+61} ${q(10)},${s+50}
        Q${q(6)},${s+39} ${q(-3)},${s+31} Z`;
      const sleeve = `M${q(-6)},${s+12} Q${q(7)},${s+6} ${q(13)},${s+18}
        L${q(16)},${s+27} Q${q(6)},${s+35} ${q(-4)},${s+33} Z`;
      return blob(limb, skin) + blob(sleeve, shirt, 4);
    }
    const limb = `M${q(-7)},${s+13}
      Q${100+side*33},${cy+4} ${t(-9)},${ay+6}
      Q${t(-10)},${ay-11} ${t(1)},${ay-11}
      Q${t(10)},${ay-9} ${t(9)},${ay+3}
      Q${ac+side*7},${cy+14} ${q(9)},${s+22} Z`;
    const sleeve = `M${q(-7)},${s+8}
      Q${q(3)},${s+1} ${q(14)},${s+(up?-2:21)}
      Q${q(11)},${s+(up?13:30)} ${q(5)},${s+25}
      Q${q(-5)},${s+24} ${q(-7)},${s+8} Z`;
    return blob(limb, skin) + blob(sleeve, shirt, 4);
  }
  parts.push(leg(R, pose.rightLeg), leg(-R, pose.leftLeg));
  parts.push(arm(R, pose.rightArm), arm(-R, pose.leftArm));
  const w = G.body/2, y = G.sy-3, h = G.hip;
  const torso = `M${100-w+8},${y+10}
    Q100,${y-10} ${100+w-8},${y+10}
    Q${100+w-4},${y+24} ${100+w+1},${h-17}
    Q${100+w+3},${h-4} ${100+w-7},${h+2}
    Q100,${h+12} ${100-w+7},${h+2}
    Q${100-w-3},${h-4} ${100-w-1},${h-17}
    Q${100-w+4},${y+24} ${100-w+8},${y+10} Z`;
  parts.push(blob(torso, shirt));
  parts.push(`<path d="M${100-w+9},${h-6} Q101,${h+3} ${100+w-9},${h-6}" fill="none" stroke="${ink}" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>`);
  if (!back) {
    parts.push(`<circle cx="116" cy="${G.sy + 18}" r="4.5" fill="#fff0bd" stroke="${ink}" stroke-width="1.7"/>`);
  }
  // Neutral neck is short enough for the generated chin to always overlap.
  parts.push(`<rect x="93" y="${y - 6}" width="14" height="11" rx="4" fill="${skin}"/>`);
  const [hx, hy, hw, hh] = G.head;
  parts.push(`<image x="${hx}" y="${hy}" width="${hw}" height="${hh}" href="${portrait}"/>`);
  if (flag) {
    const { x: px, y: py, side } = flag, a = px + side * 33, top = py - 44;
    parts.push(edged(`M${px},${py + 9} L${px},${top}`, "#e0aa70", 2.8));
    parts.push(blob(`M${px},${top} Q${px + side * 14},${top - 4} ${a},${top + 2} L${a},${top + 24} Q${px + side * 14},${top + 18} ${px},${top + 22} Z`, "#e95d4e", 4));
    parts.push(oval(px, py + 2, 8, 9, skin));
  }
  return `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" data-portrait-rig="">${parts.join("")}</svg>`;
}

function describeFigure(pose, back) {
  const view = back ? "後ろ姿" : "正面";
  // The character's right appears on our right from behind, reversed when flipped.
  const rightOnScreen = back !== pose.flip;
  const side = rightOnScreen ? "右" : "左";
  const opposite = rightOnScreen ? "左" : "右";
  const base = POSE_BASES[pose.base];
  if (base.flag) return `${view}。画面の${side}側に旗があります。`;
  if (pose.symmetric) return `${view}。両手を上げています。`;
  const raised = [];
  if (base.rightArm) raised.push(`${side}側の手`);
  if (base.rightLeg) raised.push(`${side}側の足`);
  if (base.leftLeg) raised.push(`${opposite}側の足`);
  return `${view}。画面の${raised.join("と")}を上げています。`;
}

// Keep the accessible name on the wrapper when the PNG replaces the SVG.
function figureEl(ch, pose, back) {
  const el = document.createElement("div");
  el.className = "fig" + (pose.flip ? " flip" : "");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", describeFigure(pose, back));
  el.innerHTML = figureSvg(ch, pose.base, back);
  const img = new Image();
  img.alt = "";
  let fullPoseLoaded = false;
  img.onload = () => {
    fullPoseLoaded = true;
    el.replaceChildren(img);
  };
  const portrait = new Image();
  portrait.onload = () => {
    if (!fullPoseLoaded) el.innerHTML = portraitFigureSvg(ch, pose.base, back, portrait.src);
  };
  portrait.src = `images/people/portraits/${ch.id}${back ? "_back" : ""}.webp`;
  img.src = `images/people/${ch.id}_${pose.base}${back ? "_back" : ""}.png`;
  return el;
}
