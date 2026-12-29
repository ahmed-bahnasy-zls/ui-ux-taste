import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api, imageFiles, isEditable, linksIn, useAction } from './api.js';
import { JobNotices } from './JobCard.jsx';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function Tray({ files, hasLink, onRemove, onSeparate, disabled }) {
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);
  return (
    <div className="tray">
      <ul className="tray-files">
        {files.map((file, i) => (
          <li key={previews[i]}>
            <img src={previews[i]} alt={file.name || `Screenshot ${i + 1}`} />
            <button type="button" className="tray-remove" onClick={() => onRemove(i)} disabled={disabled} aria-label={`Remove ${file.name || `screenshot ${i + 1}`}`}>
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ul>
      <p className="tray-note">
        {hasLink ? `${plural(files.length, 'screenshot')} will be added with this website.` : `One reference, ${plural(files.length, 'screenshot')}.`}
        {!hasLink && files.length > 1 && (
          <> <button type="button" className="text-btn" onClick={onSeparate} disabled={disabled}>Add as {files.length} references instead</button></>
        )}
      </p>
    </div>
  );
}

function Publish({ changes }) {
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  const parts = [
    changes.added.length && `${changes.added.length} added`,
    changes.updated.length && `${changes.updated.length} edited`,
    changes.removed.length && `${changes.removed.length} deleted`,
  ].filter(Boolean);
  useEffect(() => { if (parts.length) setDone(false); }, [parts.length]);
  if (!parts.length && !error) return done ? <p className="publish" role="status">Published. The live site updates in about a minute.</p> : null;
  return (
    <div className="publish">
      <span>{parts.join(', ')}. Not on the live site yet.</span>
      <button type="button" className="text-btn" disabled={Boolean(busy)} aria-busy={Boolean(busy)} onClick={() => run('publish', api.publish).then((ok) => ok && setDone(true))}>
        {busy ? 'Publishing' : 'Publish'}
      </button>
      {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}
    </div>
  );
}

// Paste, drop or choose. With a reference open, screenshots go to that reference.
export default function AddBar({ target, jobs, changes, onAdded, onOpen }) {
  const [url, setUrl] = useState('');
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const { busy, error, run, setError } = useAction();
  const fileRef = useRef(null);
  const latest = useRef();

  const submit = async (batch) => {
    const ok = await run('add', async () => { for (const one of batch) await api.add(one); });
    if (ok) onAdded();
    return ok;
  };
  const take = (incoming) => {
    const images = imageFiles(incoming);
    if (!images.length) return setError('Those are not images. Use PNG, JPG, WebP, AVIF or GIF.');
    setError('');
    if (target) return run('attach', () => api.addImages(target.id, images));
    return setFiles((current) => [...current, ...images]);
  };
  const takeLinks = (links) => {
    if (files.length && links.length === 1) return setUrl(links[0]);
    return submit(links.map((link) => ({ url: link })));
  };
  const onSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim() && !files.length) return setError('Paste a website link or choose a screenshot first.');
    if (await submit([{ url: url.trim(), files }])) {
      setUrl('');
      setFiles([]);
    }
    return undefined;
  };
  latest.current = { take, takeLinks, target };

  useEffect(() => {
    // Dragging something that is already on this page isn't adding it.
    let fromPage = false;
    const onStart = () => { fromPage = true; };
    const onEnd = () => { fromPage = false; };
    const carries = (e, type) => [...(e.dataTransfer?.types || [])].includes(type);
    const onOver = (e) => {
      if (fromPage || !(carries(e, 'Files') || carries(e, 'text/uri-list'))) return;
      e.preventDefault();
      setDragging(true);
    };
    const onLeave = (e) => { if (!e.relatedTarget) setDragging(false); };
    const onDrop = (e) => {
      setDragging(false);
      if (fromPage) return;
      const dropped = e.dataTransfer.files;
      const links = linksIn(e.dataTransfer.getData('text/uri-list'));
      if (!dropped.length && !links.length) return;
      e.preventDefault();
      if (dropped.length) latest.current.take(dropped);
      else if (!latest.current.target) latest.current.takeLinks(links);
    };
    const onPaste = (e) => {
      const images = imageFiles(e.clipboardData?.files);
      if (images.length) {
        e.preventDefault();
        latest.current.take(images);
        return;
      }
      if (latest.current.target) return;
      const links = linksIn(e.clipboardData?.getData('text'));
      const inLinkField = e.target.id === 'add-link';
      // In a field, a single link is just text; several at once are always references.
      if (!links.length || (isEditable(e.target) && !(inLinkField && links.length > 1))) return;
      e.preventDefault();
      latest.current.takeLinks(links);
    };
    const events = { dragstart: onStart, dragend: onEnd, dragover: onOver, dragleave: onLeave, drop: onDrop, paste: onPaste };
    for (const [name, handler] of Object.entries(events)) window.addEventListener(name, handler);
    return () => { for (const [name, handler] of Object.entries(events)) window.removeEventListener(name, handler); };
  }, []);

  return (
    <section className="add" aria-label="Add to your library">
      <form className="add-pill" onSubmit={onSubmit} noValidate>
        <label className="sr-only" htmlFor="add-link">Website link</label>
        <input
          id="add-link"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(''); }}
          placeholder="Paste a website link"
          inputMode="url"
          autoComplete="off"
          spellCheck="false"
          aria-invalid={Boolean(error)}
          aria-describedby="add-hint"
        />
        <button type="button" className="icon-btn" onClick={() => fileRef.current.click()} aria-label="Choose screenshots" title="Choose screenshots">
          <Icon name="imagePlus" />
        </button>
        <button type="submit" className="btn primary" disabled={busy === 'add'} aria-busy={busy === 'add'}>{busy === 'add' ? 'Adding' : 'Add'}</button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
      </form>
      {files.length > 0 && (
        <Tray
          files={files}
          hasLink={Boolean(url.trim())}
          disabled={Boolean(busy)}
          onRemove={(at) => setFiles((current) => current.filter((_, i) => i !== at))}
          onSeparate={async () => { if (await submit(files.map((file) => ({ files: [file] })))) setFiles([]); }}
        />
      )}
      {error && !target && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}
      <JobNotices jobs={jobs} onOpen={onOpen} />
      <p className="add-hint" id="add-hint">Paste or drop links and screenshots anywhere on this page. Notes, tags and colors are filled in for you.</p>
      <Publish changes={changes} />

      {dragging && (
        <div className="drop-zone">
          <p>{target ? `Drop to add to ${target.title}` : 'Drop to add to your library'}</p>
        </div>
      )}
      {target && (busy === 'attach' || error) && (
        <p className="toast" role={error ? 'alert' : 'status'}>{error || 'Adding screenshots'}</p>
      )}
    </section>
  );
}
