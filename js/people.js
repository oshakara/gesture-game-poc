// Whole-body, pose-specific quiz illustrations for the independently reviewed roster.
// The authored picture shows the character's own right: viewer's left in
// front, viewer's right from behind. CSS handles the opposite-side pose.

const CHARACTERS = [
  "kid_m_ea", "adult_f_af", "elder_m_ea", "kid_f_ea", "adult_m_af", "elder_f_eu",
].map(id => ({ id }));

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

// An opposite facing swaps the anatomical side without changing the gesture
// that the player sees on the screen. This also flips symmetric art details.
function turnMirrorChoice({ pose, back }) {
  return { pose: mirrorPose(pose), back: !back };
}

function mirrorChoiceKey({ pose, back }) {
  return `${back ? "back" : "front"}:${pose.id}:${Number(pose.flip)}`;
}

// Each facing shows two distinct screen-side gestures. A player has to
// match both the opposite view and the screen-side limbs; either alone
// leaves two possible choices. Both hands needs a one-hand contrast.
function mirrorChoices(pose, back, singleHandOnRight) {
  const person = { pose, back };
  const distractorPose = pose.symmetric
    ? POSES.find(p => p.base === "hand" && p.flip === (back !== singleHandOnRight))
    : mirrorPose(pose);
  const alternative = { pose: distractorPose, back };
  const answer = turnMirrorChoice(person);
  return { answer, choices: [answer, person, turnMirrorChoice(alternative), alternative] };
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

function figureKey(ch, pose, back) {
  return `${ch.id}_${pose.base}${back ? "_back" : ""}`;
}

// Use separate URLs for reviewed front-art revisions. Keep the original files
// available to tabs still running a cached copy of this script. Geometry,
// back views and accessibility continue to use the canonical figure key.
const FIGURE_FRONT_ART_REVISION = Object.freeze({
  adult_f_af_cross: "eye-v2",
  adult_f_af_flag: "eye-v2",
  adult_f_af_hand: "eye-v2",
  adult_f_af_hands: "eye-v2",
  adult_f_af_leg: "eye-v2",
  adult_f_af_same: "eye-v2",
});

function figureArtPath(ch, pose, back) {
  const key = figureKey(ch, pose, back);
  const version = Object.prototype.hasOwnProperty.call(FIGURE_FRONT_ART_REVISION, key)
    ? `-${FIGURE_FRONT_ART_REVISION[key]}` : "";
  return `images/people/full/${key}${version}.png`;
}

function figureStature(ch) {
  return ch.id.startsWith("kid_") ? .86 : 1;
}

function flagFigureEl(ch, pose, back) {
  return measuredFigure(ch, pose, back, "flagArt");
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
  image.src = figureArtPath(ch, pose, back);
  el.append(image);
  return el;
}

// Keep scale relative across characters and align the authored torso and soles.
// The card (question, reveal or option) supplies a scale for the entire roster.
function measuredFigure(ch, pose, back, className, opticalScale = 1) {
  const el = figureEl(ch, pose, back);
  const [axis, , bottom] = FIGURE_ANCHORS[figureKey(ch, pose, back)];
  const unit = figureStature(ch) * opticalScale;
  el.classList.add("measuredArt", className);
  for (const [name, value] of Object.entries({
    "--sprite-height": 520,
    "--sprite-left": pose.flip ? 400 - axis : axis,
    "--sprite-bottom": bottom - 520,
  })) {
    el.style.setProperty(name, (value * unit).toFixed(4));
  }
  return el;
}

function anchoredMirrorFigure(ch, pose, back) {
  return measuredFigure(ch, pose, back, "mirrorArt");
}

function mirrorOptionScale(ch, pose) {
  // Apply the same small pose correction to both views of a character.
  return MIRROR_OPTION_OPTICAL_SCALE[figureKey(ch, pose, false)] ?? 1;
}

function mirrorOptionFigure(ch, { pose, back }) {
  const opticalScale = mirrorOptionScale(ch, pose);
  const figure = measuredFigure(ch, pose, back, "mirrorArt", opticalScale);
  const [, top, bottom] = FIGURE_ANCHORS[figureKey(ch, pose, back)];
  // Choices center the painted silhouette, not the canvas or its sole.
  const halfHeight = (bottom - top) * figureStature(ch) * opticalScale / 2;
  figure.style.setProperty("--option-painted-half-height", halfHeight);
  return figure;
}

// All four tiles share the widest centered figure's fit for this question.
function mirrorOptionFitWidth(ch, choices) {
  return 2 * Math.max(...choices.map(({ pose, back }) =>
    MIRROR_OPTION_HALF_SPAN[figureKey(ch, pose, back)] * mirrorOptionScale(ch, pose)
  ));
}
