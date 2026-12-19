/* Original small-card illustrations. See the shared 120 by 100 asset view box. */
(() => {
  const ink = "#332a30", coral = "#ee987f", gold = "#f3c568", teal = "#86c4bb";
  const white = "#fffdf8", skin = "#f8cca9", brown = "#6b4839";
  const navy = "#6e8b9d", blue = "#cce6e8", lilac = "#ded3eb";
  const fill = value => ' fill="' + value + '"';
  const path = (d, color = "none") => '<path d="' + d + '"' + fill(color) + '/>';
  const box = (x, y, w, h, r, color) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"' + fill(color) + '/>';
  const oval = (x, y, rx, ry, color) =>
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + fill(color) + '/>';
  const group = (markup, transforms) =>
    '<g' + (transforms ? ' transform="' + transforms + '"' : '') + '>' + markup + '</g>';
  const scene = markup =>
    '<g fill="none" stroke="' + ink + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' + markup + '</g>';
  const arrow = (x, y, rotation = 0, s = 1) => group(
    path("M-14-4H2v-6L15 0 2 10V4h-16Z", gold),
    'translate(' + x + ' ' + y + ') rotate(' + rotation + ') scale(' + s + ')'
  );
  const person = {
    face(closed = false) {
      return group(
        path("M-14-19q0-13 13-15 10-1 15 8l3 6q2 1 4 3 1 2-2 3l-2 1q-1 10-14 11-11 0-14-8-5 1-6-3-1-5 3-6Z", skin) +
        path("M-15-19q-4-6 0-12 3-5 10-5l1-4q7 0 10 4 7 0 10 9l-6 3-4-4-3 5-5-3-6 5-3 4Z", brown) +
        (closed ? path("M8-17q3 2 5-1") : '<ellipse cx="12" cy="-18" rx="2.4" ry="3.3" fill="' + ink + '" stroke="none"/>') +
        path("M12-8q2 1 4-1"), "scale(1)");
    },
    walking() {
      return path("M-7 24 1 27l-11 12h-6q-4-1-2-5l8-7Z", navy) +
        path("M2 25 11 24l7 10h4q3 2 1 5H12l-9-9Z", navy) +
        path("M-17 36h8l-2 6H-23q-4-2 0-5Z", white) +
        path("M15 35h7q5 0 6 4 0 3-4 3H13Z", white) +
        path("M-7-3Q4-6 12 3l1 22q-9 7-24 0l1-20Z", coral) +
        path("M4 3 9 11l8 2q5 2 3 6-1 2-5 2l-13-3-4-10Z", skin) +
        path("M0 2q5-2 8 3l3 6-9 4-4-7Z", coral) + this.face();
    },
    standing() {
      return path("M-10 21h21v13H5l-2-6-2 6h-12Z", navy) +
        path("M-11 33h8v9h-9Z" + "M4 33h7l2 9H4Z", skin) +
        path("M-12 40h8v7h-13q-4-2 0-5ZM5 40h8l5 4q1 3-3 3H4Z", white) +
        path("M-8-3q7-4 16 0 4 1 7 7l5 13q1 4-2 5-3 2-5-2l-3-6 2 11q-10 5-25 0l2-12-3 6q-2 4-5 1-2-1-1-5l5-14q2-4 11-7Z", coral) +
        this.face();
    },
    sitting() {
      return path("M-10 18h17l15 5q4 1 3 6l-6 14h-7l2-13-18-1q-8 0-8-5Z", navy) +
        path("M13 41h7l6 4q2 4-3 4H11Z", white) +
        path("M-9-3q7-4 16 0 5 2 7 9l-2 14-9 4-14-4 1-18Z", coral) +
        path("M3 5q3-1 6 3l1 6 11 5q4 3 1 6-2 2-6 0L3 20 0 10Z", skin) +
        path("M0 5q5-4 9 2l2 5-10 3-2-6Z", coral) + this.face();
    },
  };
  const moveChild = (x, y, z, left) => group(person.walking(),
    'translate(' + x + ' ' + y + ') scale(' + (left ? -z : z) + ' ' + z + ')');

  const bend = raised => {
    if (!raised) return scene(
      path("M36 42Q61 40 88 42l7 1 3-5q2-2 4 0l-1 5h5q5 0 5 5t-5 6H85L36 55Z", skin) +
      path("M16 40q3-5 11-5h14l3 22-16 3q-11 1-13-8Z", coral) +
      path("M43 69h27m5 0h5")
    );
    const forearm = "M47 67Q52 77 65 69L84 44";
    return scene(path("M17 17q15-7 22 4l8 28-22 8-10-22q-5-12 2-18Z", coral) +
      path("M26 54 43 47l8 17q3 4-1 9t-9 1Z", skin) +
      '<path d="' + forearm + '" stroke-width="17"/><path d="' + forearm + '" stroke="' + skin + '" stroke-width="10.6"/>' +
      oval(86, 39, 8, 8.2, skin) +
      path("M65 47v-8m-6 9-4-5"));
  };

  const bus = boarding => {
    const stepChild = path("M-6 22 3 26l-4 14-9 8-6-5 9-9Z", navy) +
      path("M-15 44l6 4-2 8h-12q-4-2 0-5Z", white) +
      path("M2 23 12 20l9 2 1 9-10-1-5 4-6-5Z", navy) +
      path("M17 23h8q6 0 6 5 0 3-5 3H16Z", white) +
      path("M-7-3Q4-6 12 3l1 22q-9 7-24 0l1-20Z", coral) +
      path("M3 3q3-3 7 2l4 3 10-6q4-2 6 1 2 3-2 6l-13 7q-3 2-6-1L3 9Z", skin) +
      path("M0 3q3-5 8-2l5 6-8 7-5-5Z", coral) + person.face();
    return scene(path("M9 84h103") +
      group(path("M17 63V27q0-9 9-10h58q14 1 17 13l5 17v20q0 6-6 6H25q-8-1-8-10Z", teal) +
        path("M30 22h42v20H24V31q0-9 6-9Z", blue) +
        path("M42 23v18M58 23v18") + path("M83 22q10 2 13 12l2 10H83Z", blue) +
        oval(35, 74, 9, 9, ink) + oval(91, 74, 9, 9, ink) +
        '<g stroke="none">' + oval(35, 74, 3, 3, white) + oval(91, 74, 3, 3, white) + '</g>' +
        box(60, 39, 22, 34, 2, white) +
        path("M60 57h11v7h11v9H60Z", navy), "translate(-1 0) scale(.83 1)") +
      (boarding
        ? group(stepChild, "translate(69 55) scale(-.51 .51)") + arrow(80, 42, 146, .62)
        : moveChild(94, 61, .53, false) + arrow(100, 28, 16, .62)));
  };

  const door = open => scene(
    box(29, 12, 58, 76, 3, lilac) +
    box(36, 18, 44, 69, 1, open ? blue : coral) +
    (open ? path("M37 19 64 29v53l-27 5Z", coral) + oval(57, 57, 2, 2, gold) +
      path("M65 77 80 76") : oval(71, 55, 2.7, 2.7, gold)) +
    path("M20 89h79")
  );

  const elevator = up => {
    const cabY = up ? 17 : 57;
    return scene(box(22, 10, 54, 80, 5, lilac) +
      path("M30 17v64m38-64v64M31 49h36") +
      box(32, cabY, 34, 25, 3, teal) +
      box(38, cabY + 5, 22, 17, 1, blue) +
      path("M49 " + (cabY + 6) + "v15") + arrow(93, 50, up ? -90 : 90, .92));
  };

  const room = inward => scene(
    path("M12 84h97") +
    box(38, 13, 47, 70, 3, lilac) +
    box(45, 20, 34, 63, 2, blue) +
    path("M45 41l12-4m-12 28 33 1M79 20 99 27v50l-20 6Z", teal) +
    oval(91, 53, 2, 2, gold) +
    moveChild(inward ? 57 : 26, 56, .63, !inward) +
    arrow(59, 13, inward ? 0 : 180, .72)
  );

  const car = moving => scene(
    path("M10 78h100") +
    path("M28 67v-14q0-6 12-9l10-15q3-4 7-4h21q6 0 9 5l8 14 9 5q5 2 5 8v10Z", coral) +
    path("M48 44l9-12h21l8 12Z", blue) +
    path("M67 34v9") +
    path("M97 52h10v7H97Z", gold) +
    oval(47, 68, 9, 9, ink) + oval(90, 68, 9, 9, ink) +
    '<g stroke="none">' + oval(47, 68, 3, 3, white) + oval(90, 68, 3, 3, white) + '</g>' +
    (moving ? path("M10 39h25M9 48h15M12 59h10") :
      path("M108 76v-7m-85 7v-5") + path("M18 20h10l4 4v9l-4 4H18l-4-4v-9Z", coral) +
      path("M23 38v38M18 29h10"))
  );

  const outing = leaving => scene(
    box(14, 36, 46, 45, 2, white) +
    path("M10 37 37 16l28 21Z", coral) +
    box(22, 44, 12, 12, 2, blue) +
    box(40, 48, 14, 33, 2, teal) +
    oval(50, 65, 1, 1, gold) +
    path("M10 83h100") +
    moveChild(83, 58, .58, !leaving) +
    arrow(83, 15, leaving ? 0 : 180, .83)
  );

  const posture = seated => scene(
    path("M13 88h95") +
    box(25, 33, 13, 30, 4, teal) +
    path("M28 58v29m24-29v29") +
    box(25, 54, 32, 9, 3, teal) +
    group(seated ? person.sitting() : person.standing(), seated ? "translate(43 42) scale(.9)" : "translate(72 43) scale(.9)")
  );

  const shoes = wearing => scene(
    path("M20 17q12-7 31-1l-1 24 6 14-20 10-14-26Z", navy) +
    path("M39 59l15-7 9 13q5 4 12 3 9-2 13 4l2 6q-15 9-33 4-5-1-8-7Z", skin) +
    (wearing
      ? path("M47 67q8-4 14-4l6 7q16-4 27 1 7 3 7 10v4H47v-6Z", coral) +
        path("M48 83h52v5H48Z", white) + path("M61 70l5 6m1-7 6 6") +
        arrow(84, 42, 140, .82)
      : path("M67 76q15-5 27-3 8 1 10 7l1 5H69Z", coral) +
        path("M70 83h35v5H72Z", white) + path("M79 77l5 4m1-5 5 4") +
        arrow(82, 45, -35, .82))
  );

  const sleep = awake => scene(
    path("M12 65v24m93-24v24") +
    box(12, 61, 93, 18, 4, lilac) +
    box(16, 47, 29, 14, 6, white) +
    (awake
      ? group(path("M-7-3q8-5 15 1 5 5 6 17l-2 10h-23V9q0-7 4-12Z", coral) +
        path("M2 6q4-2 6 1l2 7 7 4q4 3 1 6l-3 1-11-7-3-4Z", skin) +
        person.face(), "translate(44 40) scale(.79)") +
        path("M35 60q13-14 27-6l17-2q14-1 21 9v12H35Z", teal)
      : group(person.face(true), "translate(39 63) rotate(-75) scale(.72)") +
        path("M43 60q10-13 25-8 11 2 17 0 11 1 15 10v11H42Z", teal)) +
    path("M54 65h38") +
    (awake ? oval(97, 22, 8, 8, gold) + path("M97 9v3m0 20v3m10-13h3M84 22h3") :
      path("M103 15q-2 11-13 12 7 9 17 3 7-5 3-15-3 1-7 0Z", gold))
  );

  Object.assign((window.ASOBI_OPPOSITES_ART ||= {}), {
    bend: [bend(true), bend(false)],
    bus: [bus(true), bus(false)],
    door: [door(true), door(false)],
    elevator: [elevator(true), elevator(false)],
    "enter-exit": [room(true), room(false)],
    motion: [car(true), car(false)],
    outing: [outing(true), outing(false)],
    posture: [posture(false), posture(true)],
    shoes: [shoes(true), shoes(false)],
    sleep: [sleep(false), sleep(true)],
  });
})();
