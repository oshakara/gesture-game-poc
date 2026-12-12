// Whole-body, pose-specific quiz illustrations for the independently reviewed roster.
// The authored picture shows the character's own right: viewer's left in
// front, viewer's right from behind. CSS handles the opposite-side pose.

const CHARACTERS = [
  {
    "id": "kid_m_ea",
    "flagBodyX": [235, 159]
  },
  {
    "id": "adult_f_af",
    "flagBodyX": [221, 175]
  },
  {
    "id": "elder_m_ea",
    "flagBodyX": [253, 137]
  },
  {
    "id": "kid_f_ea",
    "flagBodyX": [221, 196]
  },
  {
    "id": "adult_m_af",
    "flagBodyX": [237, 150]
  },
  {
    "id": "elder_f_eu",
    "flagBodyX": [242, 169]
  }
];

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

// Centre the person (not the flag) in the left/right card only. Coordinates
// are measured in the 400px flag illustration, for the authored front/back.
function flagFigureEl(ch, pose, back) {
  const el = figureEl(ch, pose, back);
  const [frontX, backX] = ch.flagBodyX;
  const shift = (200 - (back ? backX : frontX)) / 4;
  el.style.setProperty("--body-shift", `${pose.flip ? -shift : shift}%`);
  return el;
}

function figureEl(ch, pose, back) {
  const el = document.createElement("div");
  el.className = "fig" + (pose.flip ? " flip" : "");
  el.setAttribute("role", "img");
  const description = describeFigure(pose, back);
  el.setAttribute("aria-label", description);
  const image = new Image();
  image.alt = "";
  image.addEventListener("error", () => {
    const fallback = document.createElement("span");
    fallback.className = "figFallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = description;
    el.replaceChildren(fallback);
  }, { once: true });
  image.src = `images/people/full/${ch.id}_${pose.base}${back ? "_back" : ""}.png`;
  el.append(image);
  return el;
}

// A picture's transparent padding and a raised arm do not define where
// a person is standing. Use the drawn body axis and painted foot baseline.
function anchoredMirrorFigure(ch, pose, back) {
  const el = figureEl(ch, pose, back);
  const key = `${ch.id}_${pose.base}${back ? "_back" : ""}`;
  const data = MIRROR_ANCHORS[key];
  if (!data) return el;
  const [axis, top, bottom] = data;
  const inkHeight = bottom - top;
  const canvasHeight = 520, canvasWidth = 400;
  const x = pose.flip ? canvasWidth - axis : axis;
  el.classList.add("mirrorArt");
  for (const [name, value] of Object.entries({
    "--sprite-height": canvasHeight,
    "--sprite-left": x,
    "--sprite-bottom": bottom - canvasHeight,
  })) {
    el.style.setProperty(name, `${(value * 100 / inkHeight).toFixed(4)}cqh`);
  }
  return el;
}
