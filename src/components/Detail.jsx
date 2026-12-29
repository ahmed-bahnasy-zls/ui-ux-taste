import React, { useCallback, useEffect, useRef, useState } from 'react';
import { domain } from './Card.jsx';
import Icon from './Icon.jsx';
import EditForm from '../studio/EditForm.jsx';
import { LOCAL, api, isEditable, useAction } from '../studio/api.js';

function toPrompt(item) {
  const lines = [
    `Design reference: ${item.title}${item.url ? ` (${item.url})` : ''}`,
    `${item.more.length ? 'Images' : 'Image'}: ${[item.file, ...item.more.map((m) => m.file)].join(', ')}`,
    `Category: ${item.category}`,
    `Tags: ${item.tags.join(', ')}`,
    item.components?.length ? `Components: ${item.components.join(', ')}` : null,
    item.palette.length ? `Palette: ${item.palette.join(', ')}` : null,
    item.type ? `Typography: ${item.type}` : null,
    item.library
      ? `Design spec: ux-ui-agent-skills library "${item.library}" (design-systems/library/${item.library}/DESIGN.md)`
      : null,
    item.notes ? `Why it works: ${item.notes}` : null,
    item.steal?.length ? `Borrow:\n${item.steal.map((s) => `- ${s}`).join('\n')}` : null,
  ];
  return lines.filter(Boolean).join('\n');
}

export default function Detail({ item, job, categories, onClose, onPrev, onNext }) {
  const [copied, setCopied] = useState(null);
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const dirty = useRef(false);
  const onDirty = useCallback((value) => { dirty.current = value; }, []);
  // Unsaved edits are never dropped without asking.
  const leave = (go) => {
    if (editing && dirty.current) setLeaving(() => go);
    else go();
  };
  const stopEditing = () => { setEditing(false); setLeaving(null); };
  const { busy, error, run } = useAction();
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
      if (e.key === 'Escape') {
        if (leaving) setLeaving(null);
        else if (editing) leave(stopEditing);
        else onClose();
      }
      // Arrow keys belong to the text while editing.
      if (editing || isEditable(e.target)) return;
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, leaving, onClose, onPrev, onNext]);

  const copy = async (text, key) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="overlay" onClick={() => leave(onClose)}>
      <div className="detail" role="dialog" aria-modal="true" aria-label={item.title} onClick={(e) => e.stopPropagation()}>
        <div className="detail-media" ref={mediaRef} tabIndex={0} role="region" aria-label={`Screenshots of ${item.title}`}>
          {item.image ? (
            [item.image, ...item.more.map((m) => m.url)].map((src, i) => (
              <img key={src} src={src} alt={i ? `${item.title}, screenshot ${i + 1}` : `Screenshot of ${item.title}`} />
            ))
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
              <button className="icon-btn" onClick={() => leave(onPrev)} disabled={!onPrev} aria-label="Previous"><Icon name="prev" /></button>
              <button className="icon-btn" onClick={() => leave(onNext)} disabled={!onNext} aria-label="Next"><Icon name="next" /></button>
              <button className="icon-btn" ref={closeRef} onClick={() => leave(onClose)} aria-label="Close"><Icon name="close" /></button>
            </div>
          </div>

          {LOCAL && editing ? (
            <EditForm
              item={item}
              job={job}
              categories={categories}
              leaving={Boolean(leaving)}
              onDirty={onDirty}
              onStay={() => setLeaving(null)}
              onDiscard={() => { const go = leaving; stopEditing(); go(); }}
              onDone={stopEditing}
              onDeleted={onClose}
            />
          ) : (<>
          <h2>{item.title}</h2>
          {item.url && (
            <a className="site-link" href={item.url} target="_blank" rel="noreferrer">
              Visit {domain(item.url)} <Icon name="external" />
            </a>
          )}

          {(job || error) && (
            <p className={job && job.status !== 'failed' ? 'detail-job' : 'form-error'} role={job && job.status !== 'failed' ? 'status' : 'alert'}>
              {job && job.status !== 'failed' ? <><span className="spinner" aria-hidden="true" /> {job.step}</> : <><Icon name="alert" /> {error || job.error}</>}
            </p>
          )}

          <p className="detail-notes">{item.notes || 'No notes yet.'}</p>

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

          {item.tags.length > 0 && (
            <section>
              <h4>Tags</h4>
              <div className="card-tags">{item.tags.map((t) => <span key={t}>{t}</span>)}</div>
            </section>
          )}

          <button className="btn primary wide" onClick={() => copy(toPrompt(item), 'prompt')}>
            {copied === 'prompt' ? 'Copied to clipboard' : 'Copy as Claude Code prompt'}
          </button>
          {LOCAL && (
            <div className="edit-row">
              <button type="button" className="btn small" onClick={() => setEditing(true)}>Edit</button>
              <button type="button" className="btn small" disabled={Boolean(busy) || (job && job.status !== 'failed')} onClick={() => run('notes', () => api.writeNotes(item.id))}>
                {item.notes ? 'Rewrite notes' : 'Write notes'}
              </button>
            </div>
          )}
          </>)}
        </aside>
      </div>
    </div>
  );
}
