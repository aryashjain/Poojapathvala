// Amazon Associates links.
// Items whose url is still PLACEHOLDER are hidden. Set enabled to false to hide every box.
// Amazon requires the disclosure text to stay on any page that shows these links.
export const AFFILIATES = {
  enabled: true,
  disclosure: 'As an Amazon Associate, Poojapathvala earns from qualifying purchases.',
  // Shown on every text page, under "Pooja samagri".
  // `for` lists words that match a text's slug, title or tags. `general` items show on every text.
  // A text shows its matching items first, then the general ones. With no match, only general items show.
  items: [
    { label: 'Pooja samagri kit (Lakshmi and Ganesh)', url: 'https://link.amazon/B0eHFRAYz', for: ['lakshmi', 'ganesh', 'diwali'] },
    { label: 'Pooja thali for aarti', url: 'https://link.amazon/B0eZddBVs', for: ['aarti'] },
    { label: 'Bhagavad Gita (hardbound)', url: 'https://link.amazon/B06eDAvTH', for: ['gita', 'geeta', 'bhagavad'] },
    { label: 'Lakshmi crystal figure', url: 'https://link.amazon/B03ZipQ78', for: ['lakshmi'] },
    { label: 'Brass diya', url: 'https://link.amazon/B05fOeNaA', for: ['aarti', 'diwali'] },
    { label: 'Agarbatti and dhoop', url: 'PLACEHOLDER', general: true },
    { label: 'Pooja essentials', url: 'https://link.amazon/B02WM6VES', general: true },
    { label: 'Japa mala (108 beads)', url: 'https://link.amazon/B0iSPiUQa', for: ['mantra', 'japa'] },
    // Add a Hanuman pooja product link here once one is chosen; the placeholder keeps it hidden until then.
    { label: 'Hanuman pooja samagri', url: 'PLACEHOLDER', for: ['hanuman'] },
  ],
  // Shown on the tarot pages, under "Tarot shop".
  tarot: [
    { label: 'Tarot cards with guidebook for beginners', url: 'https://link.amazon/B0dwr1kR9' },
    { label: 'Shifu Orboot Earth (interactive globe)', url: 'https://link.amazon/B0bJFuN1t' },
  ],
};

export function activeAffiliates(group = 'items') {
  if (!AFFILIATES.enabled) return [];
  return (AFFILIATES[group] || []).filter((item) => item.url && item.url !== 'PLACEHOLDER');
}

// Products for one text: those whose `for` words match the text, then the general ones.
export function affiliatesForDoc(doc) {
  const items = activeAffiliates();
  const text = [doc.slug, doc.title, ...(doc.tags || [])].join(' ').toLowerCase();
  const matched = items.filter((item) => item.for && item.for.some((term) => text.includes(term)));
  const general = items.filter((item) => item.general);
  return matched.length ? matched.concat(general) : general;
}
