import React from 'react';

export function domain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function Card({ item, onOpen }) {
  return (
    <button className="card" onClick={onOpen} aria-label={`Open ${item.title}`}>
      <div className="thumb">
        {item.image ? (
          <img src={item.image} alt="" loading="lazy" />
        ) : (
          <div className="thumb-fallback" style={{ background: item.palette[0] }}>
            <span style={{ color: item.palette[3] || '#fff' }}>{item.title}</span>
          </div>
        )}
        <span className="badge">{item.kind === 'website' ? domain(item.url) : item.category}</span>
        {item.more.length > 0 && <span className="badge shots">{item.more.length + 1} screenshots</span>}
      </div>
      <div className="card-body">
        <div className="card-head">
          <h3>{item.title}</h3>
          <div className="swatches" aria-hidden="true">
            {item.palette.slice(0, 5).map((c) => (
              <span key={c} style={{ background: c }} />
            ))}
          </div>
        </div>
        <p className="card-notes">{item.notes || 'No notes yet.'}</p>
        <div className="card-tags">
          {item.tags.slice(0, 4).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
    </button>
  );
}
