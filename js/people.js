// Characters and poses shared by the left/right game and the mirror game.
//
// Art: images/people/<character id>_<pose base>.png for the front view and
// ..._<pose base>_back.png for the back view, e.g. kid_f_ea_flag_back.png.
// Every picture shows the character raising THEIR OWN RIGHT side: on the
// viewer's left in a front view, on the viewer's right in a back view. The
// "left" poses are the same picture flipped in the browser, so they need no art.
// Until a picture exists, a simple drawn figure stands in for it.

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
  img.onload = () => { el.replaceChildren(img); };
  img.src = `images/people/${ch.id}_${pose.base}${back ? "_back" : ""}.png`;
  return el;
}
