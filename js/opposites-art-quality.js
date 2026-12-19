/* Original, local SVG fragments for the quality relationships. */
(() => {
  const ink = '#332a30', gold = '#f3c568', teal = '#86c4bb', coral = '#ee987f';
  const ivory = '#fffdf8', peach = '#f5bc9d', navy = '#575365', paper = '#f4e2ca';
  const group = art => '<g stroke="' + ink + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' + art + '</g>';
  const path = (d, fill = 'none', attrs = '') => '<path d="' + d + '" fill="' + fill + '" ' + attrs + '/>';
  const circle = (x,y,r,fill, attrs = '') => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + attrs + '/>';
  const rect = (x,y,w,h,r,fill, attrs = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + attrs + '/>';
  const ground = (y=86) => path('M17 ' + y + 'H103', 'none', 'stroke="#c7a897" stroke-width="2.5"');
  const book = thick => {
    const y = thick ? 40 : 58, h = thick ? 34 : 12;
    return ground(87) + path('M22 ' + y + 'l56-14 20 13-56 15Z',coral)
      + path('M22 ' + y + 'l20 14v' + h + 'l-20-14Z', '#df7d69')
      + path('M42 ' + (y+14) + 'l56-15v' + h + 'L42 ' + (y+14+h) + 'Z',paper)
      + path('M46 ' + (y+19) + 'l48-13 M45 ' + (y+9+h) + 'l49-13', 'none', 'stroke="#a66f60" stroke-width="1.7"')
      + path('M36 ' + (y+3) + 'l40-10', 'none', 'stroke="#f7cdb0" stroke-width="2.6"');
  };
  const cord = thick => {
    const shape = 'M22 63C42 32 79 32 98 61';
    return path(shape,'none','stroke-width="' + (thick ? 17 : 6) + '"') 
      + path(shape,'none','stroke="' + teal + '" stroke-width="' + (thick ? 11 : 2.3) + '"')
      + (thick ? path('M34 49l4 8m12-16 3 9m13-10-1 9m16-6-4 8','none','stroke="#4b8a81" stroke-width="2.1"') : '');
  };
  const pencil = long => {
    const x=long?16:42, w=long?76:42;
    return ground(74) + rect(x,43,w,15,3,gold) + rect(x,43,11,15,3,coral)
      + path('M' + (x+w) + ' 43l17 7.5-17 7.5Z',peach)
      + path('M' + (x+w+11) + ' 48l6 2.5-6 2.5Z',ink,'stroke="none"')
      + path('M' + (x+14) + ' 51h' + (w-18),'none','stroke="#ab733d" stroke-width="1.8"');
  };
  const room = bright => rect(13,15,94,70,9, bright ? '#f6dfab' : navy)
    + path('M18 70H102','none','stroke="' + (bright ? '#b0866b' : '#888099') + '" stroke-width="2.4"')
    + (bright ? path('M53 45L32 70h64L75 45Z','#faedbe','stroke="none"')
      + path('M37 46l-7 4m58-4 7 4m-63 7-8 6m73-6 8 6','none','stroke="#af7338" stroke-width="2.6"') : '')
    + path('M64 17v13', 'none', 'stroke="' + (bright ? ink : paper) + '"')
    + path('M55 30h18l6 15H49Z',bright?gold:'#a99aa7')
    + path('M58 47q6 8 12 0', bright ? '#fff3ba' : '#b3a4ae')
    + rect(22,56,16,13,4,bright?teal:'#777789','stroke-width="2.4"')
    + rect(82,59,17,11,2,bright?coral:'#7f6e83','stroke-width="2.4"');
  const shoe = old => ground(83) + path('M18 58q7-2 12-12l8-13q2-3 7 0 10 9 20 6l8-3 9 17q6 7 18 9 6 1 8 8v4H17q-4-4 1-16Z',old?'#b8a99b':teal)
    + path(old?'M17 69q9 3 14 1l17 1 12-1 17 3 14-3 17 1v4l-10 3-36-1-19 2-26-1Z':'M17 69q15 2 31 2h60v6H17q-3-4 0-8Z',paper)
    + path('M42 42l8 5m-13-1 9 5m6-2 9 3','none','stroke="' + ivory + '" stroke-width="2.6"')
    + (old ? path('M58 57l4 5 6-4 5 5m11-5 4 5m-65-3 7 1','none','stroke="#776056" stroke-width="2.4"')
      : path('M95 34v11m-6-5h12','none','stroke="#bb8240" stroke-width="2.6"'));
  const apple = (x,y) => '<g transform="translate(' + x + ' ' + y + ')">'
    + path('M0-4c-9-6-13 1-10 9 2 6 6 8 10 5 5 3 9 1 11-5 3-8-2-15-11-9Z',coral,'stroke-width="2.5"')
    + path('M0-4v-6m1 1q3-5 7-3-2 4-7 4','none','stroke-width="2"') + '</g>';
  const tray = many => '<g>' + (many ? [[33,49],[60,49],[87,49],[45,65],[74,65]].map(p=>apple(...p)).join('') : apple(60,65))
    + path('M19 72h82l-7 11H26Z',teal) + '</g>';
  const ball = big => ground(83) + rect(19,57,22,25,4,'#c9dfd2') 
    + circle(76,big?56:70,big?26:12,gold)
    + path(big?'M69 32q24 21 18 46M54 45q22 7 45-1':'M73 59q10 9 7 21m-14-16q9 4 19 0','none','stroke="#9b6751" stroke-width="2.2"');
  const racer = fast => {
    const x=fast?78:57;
    return ground(84)
      + (fast ? path('M15 45h26m-30 9h24m-19 10h14','none','stroke="#5b9a92" stroke-width="3.2"')
        : path('M22 57h12m-16 6h8','none','stroke="#5b9a92" stroke-width="2.4"'))
      + '<g transform="translate(' + x + ' 0)">'
      + path(fast?'M-10 59l-14 12-8-1m20-8 10 10 10 1':'M-8 60l-7 12-8 4m16-16 8 12 7 2','none','stroke-width="6"')
      + path(fast?'M-18 47l-14 6m25-6 13 9':'M-15 49l-9 7m18-7 12 6','none','stroke="' + ink + '" stroke-width="6"')
      + path(fast?'M-18 47l-14 6m25-6 13 9':'M-15 49l-9 7m18-7 12 6','none','stroke="' + peach + '" stroke-width="3"')
      + path('M-19 47q10-8 17-1l-5 19-17-3Z',gold)
      + circle(0,33,13,peach)
      + path('M-12 33q-1-15 12-14 8 0 11 9-10 3-16-1l-5 9Z','#72504a')
      + circle(5,34,1.8,ink,'stroke="none"') + '</g>'
      + path('M102 83V31l-10 5 10 6','none','stroke="#806258" stroke-width="2.2"');
  };
  const wind = strong => ground(87) + path('M82 86V29','none','stroke-width="4.5"')
    + path(strong?'M80 31 31 23l5 16 44 13Z':'M80 31 56 38l-5 21 29-7Z',coral)
    + path(strong?'M45 26l4 16m8-13 5 17':'M68 35l-6 20','none','stroke="' + ivory + '" stroke-width="3.8"')
    + (strong ? path('M14 49h26q7 0 5 7m-28 5h37q8 0 6 6M23 73h30','none','stroke="#587f78" stroke-width="2.9"')
      : path('M29 56h11q5 0 4 4m-8 7h16','none','stroke="#587f78" stroke-width="2.6"'));
  const press = soft => ground(85)
    + path(soft?'M22 64q0-14 15-14h7q7 0 10 7 4 8 10 8 6 0 9-7 3-8 10-8h5q10 0 10 10v12q0 9-9 9H31q-9 0-9-9Z':'M22 68q1-14 10-18l16-6h31l14 8 5 14-5 14H29Z',soft?gold:'#a6bfc0')
    + (soft ? path('M36 64h1m-1 8h1m14-1h1m26 1h1m6-9h1', 'none','stroke="#9d703a" stroke-width="3.2"')
      : path('M35 66l13-7 8 6 12-7m6 12 10-7','none','stroke="#627d7a" stroke-width="2.2"'))
    + path('M55 16h18l-1 ' + (soft?40:23) + 'q-1 7-8 7t-9-7Z',peach)
    + path('M38 31v9m-4-2 4 4 4-4m41-7v9m-4-2 4 4 4-4','none','stroke="#956652" stroke-width="2.3"');
  const weather = hot => {
    const deco=hot ? circle(89,26,11,gold) + path('M89 9v4m15 0-3 4m5 9h5m-10 9 3 4m-15-1v5m-13-8-4 4m4-13h-5m7-10-3-3','none','stroke="#b67b43" stroke-width="2.3"')
      : path('M88 15v22m-10-16 20 11m0-11L78 32m18 10v10m-5-8 10 6','none','stroke="#578d9a" stroke-width="2.8"');
    return deco + ground(87) + path('M29 80V70q1-10 14-13l16 1q12 4 13 12v10Z', hot ? coral : teal) 
      + circle(49,43,18,peach)
      + path('M32 43q-2-17 14-20 16-2 20 14-10 3-17-4-4 9-17 10Z','#72504a')
      + circle(44,45,1.8,ink,'stroke="none"') + circle(55,45,1.8,ink,'stroke="none"')
      + path(hot?'M46 53q4 4 8 0':'M46 53q4-2 8 0','none','stroke-width="2.3"')
      + (hot ? path('M72 42q9 10 1 14-7 0-1-14Z','#9accc9','stroke-width="2.4"')
        : path('M30 33q1-18 18-18 13 0 20 17l-4 3q-15-7-31 1Z',teal)
          + path('M35 61q16 5 28-2l4 7-10 6 2 10-10 2-4-13-11-1Z',coral));
  };
  const scale = heavy => {
    const a=heavy?68:43, b=heavy?43:68;
    return ground(88) + path('M60 43v39m-15 1h30', 'none','stroke-width="4.4"')
      + path('M23 ' + (a-13) + 'L97 ' + (b-13),'none','stroke-width="4.6"')
      + path('M26 ' + (a-11) + 'l-12 31h33l-13-33 M93 ' + (b-11) + 'l-12 31h30l-13-33','none','stroke-width="2.4"')
      + rect(18,a+1,27,16,3,coral,'stroke-width="2.6"') + path('M27 ' + (a+1) + 'v-4h10v4','none','stroke-width="2.3"')
      + path('M14 ' + (a+20) + 'h33l-5 4H19Z',teal,'stroke-width="2.7"')
      + path('M87 ' + (b+18) + 'l2-14h15l3 14Z',navy,'stroke-width="2.6"')
      + path('M92 ' + (b+3) + 'q4-7 9 0','none','stroke-width="2.4"')
      + path('M81 ' + (b+20) + 'h30l-5 4H85Z',teal,'stroke-width="2.7"')
      + circle(60,43,5,gold,'stroke-width="2.5"');
  };
  const art = {
    'book-thickness': [book(true),book(false)], 'width-thin': [cord(true),cord(false)],
    length: [pencil(true),pencil(false)], light: [room(true),room(false)],
    'new-old': [shoe(false),shoe(true)], quantity: [tray(true),tray(false)],
    size: [ball(true),ball(false)], speed: [racer(true),racer(false)],
    strength: [wind(true),wind(false)], texture: [press(false),press(true)],
    weather: [weather(true),weather(false)], weight: [scale(true),scale(false)]
  };
  Object.keys(art).forEach(id => { art[id] = art[id].map(group); });
  Object.assign((window.ASOBI_OPPOSITES_ART ||= {}), art);
})();
