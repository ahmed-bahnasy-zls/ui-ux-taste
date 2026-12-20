import React, { useEffect, useRef, useState } from 'react';
import { domain } from './Card.jsx';

const Icon = ({ d }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  prev: 'M15 18l-6-6 6-6',
  next: 'M9 18l6-6-6-6',
  close: 'M18 6L6 18M6 6l12 12',
  external: 'M7 17L17 7M8 7h9v9',
};

function toPrompt(item) {
  const lines = [
    `Design reference: ${item.title}${item.url ? ` (${item.url})` : ''}`,
    item.file ? `Image: ${item.file}` : null,
    `Category: ${item.category}`,
    `Tags: ${item.tags.join(', ')}`,
    item.components?.length ? `Components: ${item.components.join(', ')}` : null,
    item.palette.length ? `Palette: ${item.palette.join(', ')}` : null,
    item.type ? `Typography: ${item.type}` : null,
    item.library
      ? `Design spec: ux-ui-agent-skills library "${item.library}" (design-systems/library/${item.library}/DESIGN.md)`
      : null,
    `Why it works: ${item.notes}`,
    item.steal?.length ? `Borrow:\n${item.steal.map((s) => `- ${s}`).join('\n')}` : null,
  ];
  return lines.filter(Boolean).join('\n');
}

export default function Detail({ item, onClose, onPrev, onNext }) {
  const [copied, setCopied] = useState(null);
  const closeRef = useRef(null);
  const mediaRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    mediaRef.current?.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [item.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onPrev, onNext]);

  const copy = async (text, key) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="detail" role="dialog" aria-modal="true" aria-label={item.title} onClick={(e) => e.stopPropagation()}>
        <div className="detail-media" ref={mediaRef}>
          {item.image ? (
            <img src={item.image} alt={`Screenshot of ${item.title}`} />
          ) : (
            <div className="thumb-fallback big" style={{ background: item.palette[0] }}>
              <span style={{ color: item.palette[3] || '#fff' }}>{item.title}</span>
            </div>
          )}
        </div>

        <aside className="detail-info">
          <div className="detail-top">
            <p className="eyebrow">{item.kind === 'website' ? 'Website' : 'Screenshot'} · {item.category}</p>
            <div className="detail-nav">
              <button className="icon-btn" onClick={onPrev} disabled={!onPrev} aria-label="Previous"><Icon d={ICONS.prev} /></button>
              <button className="icon-btn" onClick={onNext} disabled={!onNext} aria-label="Next"><Icon d={ICONS.next} /></button>
              <button className="icon-btn" ref={closeRef} onClick={onClose} aria-label="Close"><Icon d={ICONS.close} /></button>
            </div>
          </div>

          <h2>{item.title}</h2>
          {item.url && (
            <a className="site-link" href={item.url} target="_blank" rel="noreferrer">
              Visit {domain(item.url)} <Icon d={ICONS.external} />
            </a>
          )}

          <p className="detail-notes">{item.notes}</p>

          {item.steal?.length > 0 && (
            <section>
              <h4>What to borrow</h4>
              <ul className="steal">
                {item.steal.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </section>
          )}

          {item.palette.length > 0 && (
            <section>
              <h4>Palette <span className="hint">click to copy</span></h4>
              <div className="palette">
                {item.palette.map((c) => (
                  <button key={c} onClick={() => copy(c, c)} title={`Copy ${c}`}>
                    <span className="sw" style={{ background: c }} />
                    <code>{copied === c ? 'Copied' : c}</code>
                  </button>
                ))}
              </div>
            </section>
          )}

          {item.type && (
            <section>
              <h4>Typography</h4>
              <p className="muted">{item.type}</p>
            </section>
          )}

          {item.components?.length > 0 && (
            <section>
              <h4>Components</h4>
              <div className="card-tags">{item.components.map((c) => <span key={c}>{c}</span>)}</div>
            </section>
          )}

          <section>
            <h4>Tags</h4>
            <div className="card-tags">{item.tags.map((t) => <span key={t}>{t}</span>)}</div>
          </section>

          <button className="btn primary wide" onClick={() => copy(toPrompt(item), 'prompt')}>
            {copied === 'prompt' ? 'Copied to clipboard' : 'Copy as Claude Code prompt'}
          </button>
        </aside>
      </div>
    </div>
  );
}
