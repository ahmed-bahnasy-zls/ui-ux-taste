import React, { useEffect, useMemo, useRef, useState } from 'react';
import { items, allTags } from './data/index.js';
import Card from './components/Card.jsx';
import Detail from './components/Detail.jsx';

const TOP_TAGS = 14;

const KINDS = [
  { id: 'all', label: 'All' },
  { id: 'screenshot', label: 'Screenshots' },
  { id: 'website', label: 'Websites' },
];

export default function App() {
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState('');
  const [tags, setTags] = useState([]);
  const [showAllTags, setShowAllTags] = useState(false);
  const [openId, setOpenId] = useState(() => decodeURIComponent(location.hash.slice(1)) || null);
  const searchRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (kind !== 'all' && i.kind !== kind) return false;
      if (tags.length && !tags.every((t) => i.tags.includes(t))) return false;
      if (!q) return true;
      return [i.title, i.category, i.notes, i.type, i.url, ...i.tags, ...(i.steal || []), ...(i.components || [])]
        .filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [kind, query, tags]);

  // Keep the open card in the URL so a design can be linked directly.
  useEffect(() => {
    history.replaceState(null, '', openId ? `#${encodeURIComponent(openId)}` : location.pathname);
  }, [openId]);

  useEffect(() => {
    const onHash = () => setOpenId(decodeURIComponent(location.hash.slice(1)) || null);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleTag = (t) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  const counts = {
    all: items.length,
    screenshot: items.filter((i) => i.kind === 'screenshot').length,
    website: items.filter((i) => i.kind === 'website').length,
  };
  const openIndex = filtered.findIndex((i) => i.id === openId);
  const openItem = items.find((i) => i.id === openId);

  return (
    <div className="page">
      <header className="hero">
        <p className="eyebrow">Personal reference · {items.length} entries</p>
        <h1>
          My UI/UX <em>taste</em>
        </h1>
        <p className="lede">
          Screenshots and websites I keep coming back to, each with notes on what makes it work and what to borrow.
          Open a card and copy it as a prompt for Claude Code.
        </p>
      </header>

      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Type">
          {KINDS.map((k) => (
            <button
              key={k.id}
              role="tab"
              aria-selected={kind === k.id}
              className={kind === k.id ? 'active' : ''}
              onClick={() => setKind(k.id)}
            >
              {k.label} <span className="count">{counts[k.id]}</span>
            </button>
          ))}
        </div>
        <label className="search">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, colors, fonts…"
            aria-label="Search"
          />
          <kbd>/</kbd>
        </label>
      </div>

      <div className="tags" aria-label="Filter by tag">
        {(showAllTags ? allTags : allTags.slice(0, TOP_TAGS).concat(tags.filter((t) => allTags.indexOf(t) >= TOP_TAGS))).map((t) => (
          <button key={t} className={`chip ${tags.includes(t) ? 'on' : ''}`} aria-pressed={tags.includes(t)} onClick={() => toggleTag(t)}>
            {t}
          </button>
        ))}
        {allTags.length > TOP_TAGS && (
          <button className="chip more" onClick={() => setShowAllTags((v) => !v)}>
            {showAllTags ? 'Fewer tags' : `+${allTags.length - TOP_TAGS} more`}
          </button>
        )}
        {tags.length > 0 && (
          <button className="chip clear" onClick={() => setTags([])}>
            Clear filters
          </button>
        )}
      </div>

      {filtered.length ? (
        <main className="grid">
          {filtered.map((item) => (
            <Card key={item.id} item={item} onOpen={() => setOpenId(item.id)} />
          ))}
        </main>
      ) : (
        <div className="empty">
          <p>Nothing matches these filters.</p>
          <button className="btn" onClick={() => { setQuery(''); setTags([]); setKind('all'); }}>
            Reset filters
          </button>
        </div>
      )}

      <footer className="foot">
        Add a screenshot: drop it into <code>images/</code>, then describe it in <code>src/data/designs.js</code>. Add a site:
        edit <code>src/data/websites.js</code> and run <code>npm run capture</code>.
      </footer>

      {openItem && (
        <Detail
          item={openItem}
          onClose={() => setOpenId(null)}
          onPrev={openIndex > 0 ? () => setOpenId(filtered[openIndex - 1].id) : null}
          onNext={openIndex >= 0 && openIndex < filtered.length - 1 ? () => setOpenId(filtered[openIndex + 1].id) : null}
        />
      )}
    </div>
  );
}
