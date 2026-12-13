// Choose the whole hand together. A residual path can move a previously
// selected card to another month to make room for a more constrained card.
function makeSeasonDealer(cards, shuffle = shuffled) {
  const unique = new Map();
  for (const card of cards) {
    if (card.quiz !== false && !unique.has(card.id)) unique.set(card.id, card);
  }
  const eligible = [...unique.values()];
  const histories = new Map();
  const frequency = (map, key) => map.get(key) || 0;
  const bump = (map, key) => map.set(key, frequency(map, key) + 1);
  function history(category) {
    if (!histories.has(category)) histories.set(category, {
      months: new Map(), seasons: new Map(), cardIds: new Map(),
      lastShown: new Map(), shown: 0,
    });
    return histories.get(category);
  }

  function draw(category) {
    const mixed = category === "all";
    const pool = shuffle(mixed ? eligible.slice() : eligible.filter(card => card.category === category));
    const size = Math.min(mixed ? 10 : 8, pool.length);
    if (!size) return [];

    const seen = history(category);
    // Normally the least-used cards win ties. If a card has waited more than
    // two passes through the pool, reserve a slot for the oldest such card.
    // This also reaches cards that cannot fit the preferred balance.
    const oldest = pool.reduce((a, b) =>
      frequency(seen.lastShown, a.id) <= frequency(seen.lastShown, b.id) ? a : b);
    const overdue = seen.shown - frequency(seen.lastShown, oldest.id) >= 2 * pool.length;

    const graph = [[], []], source = 0, sink = 1;
    const nodes = new Map();
    function node(key) {
      if (!nodes.has(key)) nodes.set(key, graph.push([]) - 1);
      return nodes.get(key);
    }
    function connect(from, to, cost) {
      const edge = { to, cost, spare: true, reverse: graph[to].length };
      graph[to].push({ to: from, cost: -cost, spare: false, reverse: graph[from].length });
      graph[from].push(edge);
      return edge;
    }
    function parallel(from, to, capacity, cost) {
      for (let n = 0; n < Math.min(size, capacity); ++n) connect(from, to, cost(n));
    }
    function counts(key) {
      const map = new Map();
      pool.forEach(card => bump(map, key(card)));
      return map;
    }
    function ranks(map, keys) {
      const values = [...new Set([...keys].map(key => frequency(map, key)))].sort((a, b) => a - b);
      return key => values.indexOf(frequency(map, key));
    }

    const categoryKey = card => card.category;
    const seasonKey = card => card.season;
    const pairKey = card => card.category + "/" + card.season;
    // A calendar month belongs to one season in the catalog. Keep the season
    // in the key so malformed data cannot route a card to the wrong season.
    const monthKey = card => card.season + "/" + card.month;
    const groups = counts(categoryKey), seasons = counts(seasonKey);
    const pairs = counts(pairKey), months = counts(monthKey);
    const seasonRank = ranks(seen.seasons, seasons.keys());
    const monthRank = ranks(seen.months, months.keys());
    const cardRank = ranks(seen.cardIds, pool.map(card => card.id));
    // Costs, in priority order: overdue card, category balance, season
    // balance, distinct months, spread within a category, season rotation,
    // card coverage, month rotation. Bound lower priorities by hand size
    // and available ranks to keep the scale independent of history length.
    const cardUnit = 1 + size * months.size;
    const rotationUnit = 1 + size * (pool.length * cardUnit + months.size);
    const spreadUnit = 1 + size * (seasons.size * rotationUnit + pool.length * cardUnit + months.size);
    const monthUnit = (size * size + 1) * spreadUnit;
    const seasonUnit = (size * size + 1) * monthUnit;
    const categoryUnit = (size * size + 1) * seasonUnit;
    const overdueUnit = (size * size + 1) * categoryUnit;

    for (const [key, capacity] of groups) {
      parallel(source, node("category:" + key), capacity, n => n * categoryUnit);
    }
    for (const [key, capacity] of seasons) {
      parallel(node("season:" + key), sink, capacity, n => n * seasonUnit + seasonRank(key) * rotationUnit);
    }
    const connected = new Set();
    const selections = pool.map(card => {
      const pair = pairKey(card), month = monthKey(card);
      const pairNode = node("pair:" + pair), monthNode = node("month:" + month);
      if (!connected.has(pairNode)) {
        parallel(node("category:" + categoryKey(card)), pairNode, pairs.get(pair), n => mixed ? n * spreadUnit : 0);
        connected.add(pairNode);
      }
      if (!connected.has(monthNode)) {
        parallel(monthNode, node("season:" + seasonKey(card)), months.get(month),
          n => (n ? monthUnit : 0) + monthRank(month));
        connected.add(monthNode);
      }
      return connect(pairNode, monthNode, cardRank(card.id) * cardUnit -
        (overdue && card === oldest ? overdueUnit : 0));
    });

    // Successive shortest augmenting paths. The shortest-path pass is
    // bounded even when a month has no cards or a preferred quota is impossible.
    for (let flow = 0; flow < size; ++flow) {
      const distance = graph.map(() => Infinity);
      const previous = graph.map(() => null);
      distance[source] = 0;
      for (let pass = 1; pass < graph.length; ++pass) {
        let changed = false;
        for (let from = 0; from < graph.length; ++from) {
          for (const edge of graph[from]) {
            const next = distance[from] + edge.cost;
            if (!edge.spare || next >= distance[edge.to]) continue;
            distance[edge.to] = next;
            previous[edge.to] = { from, edge };
            changed = true;
          }
        }
        if (!changed) break;
      }
      if (!previous[sink]) break;
      for (let to = sink; to !== source;) {
        const { from, edge } = previous[to];
        edge.spare = false;
        graph[to][edge.reverse].spare = true;
        to = from;
      }
    }

    const queues = new Map();
    pool.forEach((card, i) => {
      if (selections[i].spare) return;
      if (!queues.has(card.season)) queues.set(card.season, []);
      queues.get(card.season).push(card);
    });
    const ordered = [];
    while (ordered.length < size && queues.size) {
      const available = [...queues].sort((a, b) => b[1].length - a[1].length);
      const [season, queue] = available.find(([key]) => key !== ordered.at(-1)?.season) || available[0];
      ordered.push(queue.shift());
      if (!queue.length) queues.delete(season);
    }
    return ordered;
  }

  function show(category, card) {
    // Opening an intro or abandoning a round must not mark unseen cards played.
    const seen = history(category);
    bump(seen.months, card.season + "/" + card.month);
    bump(seen.seasons, card.season);
    bump(seen.cardIds, card.id);
    seen.lastShown.set(card.id, ++seen.shown);
  }
  return { draw, show };
}
