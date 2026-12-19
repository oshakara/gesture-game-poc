/* Original vector cards for place, space and reference-based opposites. */
(() => {
  const ink = "#332a30", coral = "#ee987f", gold = "#f3c568", teal = "#86c4bb";
  const cream = "#fffdf8", pale = "#d9eee9", skin = "#f8d5b9", blue = "#a0ccde";
  const line = (d, extra = '') => `<path d="${d}" fill="none" ${extra}/>`;
  const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const rect = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const disk = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const art = (...parts) => `<g stroke="${ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</g>`;
  const star = (x, y) => shape(`M${x} ${y-10}l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z`, gold);
  const floor = () => line('M12 85h96', 'opacity=".45"');
  const car = () => [
    shape("M35 63V45q0-3 4-4l5-12h15q5 0 8 4l10 11 14 5q5 2 5 8v6q0 5-5 5H40q-5 0-5-5z", teal),
    shape("M44 43l4-9h11q3 0 5 3l6 6z", blue), line("M55 34v9"), disk(49,68,5,ink), disk(77,68,5,ink),
    rect(85,51,10,7,3,gold), rect(36,49,6,9,2,coral),
  ].join('');
  const frontBack = forward => art(floor(), car(), disk(forward ? 102 : 20, 68, 8, coral));
  const rightLeft = right => art(floor(), rect(53,38,14,44,4,teal), rect(48,77,24,7,3,pale),
    star(right ? 93 : 27, 49));
  const upDown = above => art(floor(), rect(25,50,70,7,3,teal), line('M32 57v26m56-26v26'),
    disk(60,above ? 36 : 70,10,coral));
  const vertical = up => art(rect(24,14,72,72,12,pale), up ? rect(54,24,12,52,6,coral) : rect(34,44,52,12,6,coral));
  const door = () => rect(26,14,68,72,5,pale) + line('M31 86h58') + disk(83,53,2.4,gold);
  const person = grown => {
    const x=58, y=grown?36:53, r=grown?12:10, waist=70, depth=grown?20:16, rise=grown?21:10;
    return [
      shape(`M${x-depth} ${waist-2}q3-${rise-1} 11-${rise}h${2*depth-22}q9 1 12 ${rise}l-7 2v9h-${2*depth-14}v-9z`, grown?teal:coral),
      line(`M${x-7} ${waist+8}v7h-4m${22} -7v7h4`),
      disk(x,y,r,skin), shape(`M${x-r} ${y-1}q0-${r+2} ${r} -${r+1}q${r} 0 ${r} ${r+1}q-7-2-11-6q-4 6-13 7z`,ink),
      disk(x-4,y+2,1,ink), disk(x+4,y+2,1,ink),
      line(`M${x-2} ${y+7}q2 2 4 0`, 'stroke-width="2.2"')
    ].join('');
  };
  const age = grown => art(door(),person(grown));
  const bookEnd = first => art(
    shape('M17 30q20-10 43 4q23-14 43-4v39q-18-7-43 5q-25-12-43-5z',teal),
    shape('M21 25q17-7 39 6q22-13 39-6v39q-18-8-39 7q-21-15-39-7z',cream),
    line('M60 31v39'),
    first ? star(40,43) : star(79,43),
    ...[29,49,70,91].map((x,i)=>disk(x,85,4.5,(first ? i===0 : i===3)?coral:cream)));
  const presence = inside => art(floor(),
    shape('M30 43l15-16h35l12 16-12 11H43z',gold),
    inside ? disk(60,40,12,coral) : disk(99,72,11,coral),
    shape('M30 43l10 37h40l12-37q-29 14-62 0z',gold),
    line('M42 80h38'));
  const distance = far => art(
    shape('M13 79q12-7 24-6q21-24 55-46l15 8Q72 53 55 81q-21 8-42-2z',pale),
    disk(25,69,8,teal), line('M26 77v7m-4 0h8'),
    far ? line('M36 71q23-20 48-34','stroke-dasharray="2 5" opacity=".65"') :
      line('M34 71l11-5','stroke-dasharray="2 5" opacity=".65"'),
    line(far ? 'M94 42v-25' : 'M56 73V48'),
    shape(far ? 'M95 17l13 6-13 6z' : 'M57 48l13 6-13 6z',coral));
  const height = high => art(
    line('M24 21v65m72-65v65'), rect(21,38,78,7,2,teal), rect(21,74,78,7,2,teal),
    disk(60,high ? 29 : 65,9,coral), line(high ? 'M60 20l2-4' : 'M60 56l2-4'));
  const space = wide => art(
    shape('M12 85V35q14-7 28-5q19-5 40 0q14-3 28 5v50z',pale),
    shape(wide ? 'M17 85l23-54h40l23 54z' : 'M41 85l12-54h14l12 54z',cream),
    line('M60 35v9m0 10v10m0 10v8','stroke-dasharray="3 3" opacity=".6"'),
    ...[24,96].map(x=>shape(`M${x-8} 47q8-23 16 0v4h-16z`,teal)));
  const pool = deep => {
    const y=deep?87:64;
    return art(
      shape(`M20 38h80l-9 ${y-38}H29z`,blue),
      line('M22 42q6-5 12 0t12 0t12 0t12 0t12 0t12 0',`stroke="${cream}" stroke-width="2.6"`),
      line('M16 30v8h8m80-8v8h-8'),
      line(`M59 46v${deep?33:15}`,'stroke-width="2.4"'),
      deep ? line('M55 50l4-4 4 4m-8 25 4 4 4-4', 'stroke-width="2.4"') :
        line('M55 50l4-4 4 4m-8 7 4 4 4-4','stroke-width="2.4"'));
  };
  const sides = draw => [draw(true), draw(false)];
  Object.assign((window.ASOBI_OPPOSITES_ART ||= {}), {
    'front-back': sides(frontBack),
    'right-left': sides(rightLeft),
    'up-down': sides(upDown),
    'vertical-horizontal': sides(vertical),
    age: sides(age),
    bookend: sides(bookEnd),
    presence: sides(presence),
    distance: sides(distance),
    height: sides(height),
    space: sides(space),
    depth: sides(pool),
  });
})();
