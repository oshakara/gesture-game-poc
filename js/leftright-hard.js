// An anatomical answer is explicit fixture data, never the screen side.
const LEFT_RIGHT_HANDSTANDS = [
  { id: "handstand-front-a", view: "front", marker: "left", side: "left" },
  { id: "handstand-front-b", view: "front", marker: "right", side: "right" },
  { id: "handstand-rear-a", view: "rear", marker: "left", side: "right" },
  { id: "handstand-rear-b", view: "rear", marker: "right", side: "left" },
];
const LEFT_RIGHT_LATERAL_PAIRS = [
  [
    { id: "lateral-0-0-right", view: "right", depth: "far", side: "left" },
    { id: "lateral-0-1-right", view: "right", depth: "near", side: "right" },
  ],
  [
    { id: "lateral-0-0-left", view: "left", depth: "far", side: "right" },
    { id: "lateral-0-1-left", view: "left", depth: "near", side: "left" },
  ],
  [
    { id: "lateral-1-0-right", view: "right", depth: "near", side: "right" },
    { id: "lateral-1-1-right", view: "right", depth: "far", side: "left" },
  ],
  [
    { id: "lateral-1-0-left", view: "left", depth: "near", side: "left" },
    { id: "lateral-1-1-left", view: "left", depth: "far", side: "right" },
  ],
];

function leftRightHardRound(shuffle = shuffled) {
  // Both answers remain possible for every shown facing, even in the current
  // round. Draw complete pairs; no exact artwork repeats in these ten cards.
  return shuffle([...LEFT_RIGHT_HANDSTANDS, ...shuffle(LEFT_RIGHT_LATERAL_PAIRS).slice(0, 3).flat()]);
}

function hardWristImage({ id }) {
  return `images/people/hard-right-left/${id}.png`;
}

function hardWristFigure(pose) {
  const el = document.createElement("div");
  el.className = "fig hardWristArt";
  el.dataset.hardPose = pose.id;
  el.setAttribute("role", "img");
  const namedSide = value => value === "right" ? "みぎ" : "ひだり";
  const description = pose.depth
    ? `かおは えの ${namedSide(pose.view)}を むく。${pose.depth === "near" ? "てまえ" : "おく"}の うでの てくびに みどりの わ。`
    : `さかだち。かおが ${pose.view === "front" ? "みえる" : "みえない"}。えの ${namedSide(pose.marker)}がわの てくびに みどりの わ。`;
  el.setAttribute("aria-label", description);
  const image = new Image(400, 520);
  image.alt = "";
  image.addEventListener("error", () => {
    const fallback = document.createElement("span");
    fallback.className = "figFallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = description;
    image.replaceWith(fallback);
  }, {once: true});
  image.src = hardWristImage(pose);
  el.append(image);
  return el;
}
