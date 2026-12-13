// A round is short, but the inventory is not. Sample fixed seasonal quotas
// while rotating the month, category/season pair, and card seen over time.
function makeSeasonDealer(cards, shuffle = shuffled) {
  const seasons = ["spring", "summer", "autumn", "winter"];
  const categories = ["event", "flower", "life", "vegetable", "fruit"];
  const histories = new Map();
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  const frequency = (map, key) => map.get(key) || 0;
  const pairOptions = seasons.flatMap((season, index) =>
    seasons.slice(index + 1).map(other => [season, other]));
  function history(category) {
    if (!histories.has(category)) histories.set(category, {
      months: new Map(), cardIds: new Map(), categorySeasons: new Map(), extras: new Map(),
    });
    return histories.get(category);
  }
  function draw(category) {
    const seen = history(category), roundMonths = new Set();
    const sorted = (values, score) => shuffle(values).sort((a, b) => score(a) - score(b));
    let slots;
    if (category === "all") {
      const extra = sorted(seasons, season => frequency(seen.extras, season)).slice(0, 2);
      const quotas = Object.fromEntries(seasons.map(season => [season, extra.includes(season) ? 3 : 2]));
      // Find a feasible assignment before selecting any cards. Each category
      // contributes twice, but never twice from the same season.
      function assign(index) {
        if (index === categories.length) return [];
        const group = categories[index];
        for (const pair of sorted(pairOptions, p =>
          p.reduce((score, s) => score + frequency(seen.categorySeasons, group + "/" + s), 0))) {
          if (pair.some(s => !quotas[s])) continue;
          pair.forEach(s => --quotas[s]);
          const following = assign(index + 1);
          if (following) return [...pair.map(s => [group, s]), ...following];
          pair.forEach(s => ++quotas[s]);
        }
        return null;
      }
      slots = assign(0);
      extra.forEach(season => bump(seen.extras, season));
    } else {
      slots = seasons.flatMap(season => [[category, season], [category, season]]);
    }

    const picked = shuffle(slots).map(([group, season]) => {
      const options = cards.filter(card =>
        card.category === group && card.season === season && !roundMonths.has(card.month));
      const months = [...new Set(options.map(card => card.month))];
      const month = sorted(months, m => frequency(seen.months, m))[0];
      roundMonths.add(month);
      return sorted(options.filter(card => card.month === month),
        card => frequency(seen.cardIds, card.id))[0];
    });
    // Interleave seasons if possible without changing the underlying draw.
    const ordered = [];
    while (picked.length) {
      const next = picked.findIndex(card => card.season !== ordered.at(-1)?.season);
      ordered.push(picked.splice(Math.max(0, next), 1)[0]);
    }
    return ordered;
  }
  function show(category, card) {
    // Opening an intro or abandoning a round must not mark unseen cards played.
    const seen = history(category);
    bump(seen.months, card.month);
    bump(seen.cardIds, card.id);
    bump(seen.categorySeasons, card.category + "/" + card.season);
  }
  return { draw, show };
}
