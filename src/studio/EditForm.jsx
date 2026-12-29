import React, { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api, imageFiles, useAction } from './api.js';
import { isWorking } from './JobCard.jsx';

const split = (text, by = /[,\n]/) => text.split(by).map((s) => s.trim()).filter(Boolean);
const HEX = /^#[0-9a-f]{6}$/i;

function Field({ id, label, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

// `leaving` is true when something else tried to close the form with unsaved changes.
export default function EditForm({ item, job, categories, leaving, onDirty, onStay, onDiscard, onDone, onDeleted }) {
  const [initial] = useState(() => ({
    title: item.title, url: item.url || '', category: item.category, type: item.type, notes: item.notes,
    tags: item.tags.join(', '), components: item.components.join(', '), palette: item.palette.join(', '), steal: item.steal.join('\n'),
  }));
  const [draft, setDraft] = useState(initial);
  const [removing, setRemoving] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useAction();
  const formRef = useRef(null);
  const coverRef = useRef(null);
  const moreRef = useRef(null);
  const keepRef = useRef(null);
  const keepShotRef = useRef(null);
  const stayRef = useRef(null);
  const isWebsite = item.kind === 'website';
  const working = Boolean(job && isWorking(job));
  const dirty = Object.keys(initial).some((key) => draft[key] !== initial[key]);

  useEffect(() => { formRef.current?.querySelector('input')?.focus(); }, []);
  useEffect(() => { if (confirming) keepRef.current?.focus(); }, [confirming]);
  useEffect(() => { if (removing) keepShotRef.current?.focus(); }, [removing]);
  useEffect(() => { if (leaving) stayRef.current?.focus(); }, [leaving]);
  useEffect(() => { onDirty(dirty); return () => onDirty(false); }, [dirty, onDirty]);

  const bind = (name) => ({ id: `edit-${name}`, value: draft[name], onChange: (e) => setDraft((d) => ({ ...d, [name]: e.target.value })) });
  const colors = split(draft.palette);
  const badColor = colors.find((c) => !HEX.test(c));

  const save = async (e) => {
    e.preventDefault();
    const entry = {
      title: draft.title, category: draft.category, type: draft.type, notes: draft.notes,
      tags: split(draft.tags), components: split(draft.components), palette: colors, steal: split(draft.steal, /\n/),
      ...((isWebsite || draft.url || item.url) && { url: draft.url }),
    };
    if (await run('save', () => api.save(item.id, entry))) onDone();
  };

  return (
    <form className="edit" ref={formRef} onSubmit={save} noValidate>
      <Field id="edit-title" label="Title"><input {...bind('title')} required /></Field>
      <Field id="edit-url" label={isWebsite ? 'Link' : 'Link (optional)'}><input {...bind('url')} inputMode="url" spellCheck="false" /></Field>
      <Field id="edit-category" label="Category">
        <input {...bind('category')} list="edit-categories" autoComplete="off" />
        <datalist id="edit-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      </Field>
      <Field id="edit-notes" label="Why it works"><textarea {...bind('notes')} rows={5} /></Field>
      <Field id="edit-steal" label="What to borrow" hint="One per line."><textarea {...bind('steal')} rows={4} aria-describedby="edit-steal-hint" /></Field>
      <Field id="edit-palette" label="Palette" hint={badColor ? `"${badColor}" isn't a six-digit hex color.` : 'Separate with commas.'}>
        <input {...bind('palette')} spellCheck="false" aria-invalid={Boolean(badColor)} aria-describedby="edit-palette-hint" />
        <div className="edit-swatches" aria-hidden="true">{colors.filter((c) => HEX.test(c)).map((c, i) => <span key={`${c}${i}`} style={{ background: c }} />)}</div>
      </Field>
      <Field id="edit-type" label="Typography"><input {...bind('type')} /></Field>
      <Field id="edit-tags" label="Tags" hint="Separate with commas."><textarea {...bind('tags')} rows={2} aria-describedby="edit-tags-hint" /></Field>
      <Field id="edit-components" label="Components" hint="Separate with commas."><textarea {...bind('components')} rows={3} aria-describedby="edit-components-hint" /></Field>

      {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}

      <div className="edit-save">
        {leaving ? (
          <div className="leave" role="alertdialog" aria-label="Discard your changes?">
            <p>Discard your changes?</p>
            <button type="button" className="btn destructive" onClick={onDiscard}>Discard</button>
            <button type="button" className="btn" ref={stayRef} onClick={onStay}>Keep editing</button>
          </div>
        ) : (
          <>
            <button type="submit" className="btn primary" disabled={Boolean(busy || badColor)} aria-busy={busy === 'save'}>{busy === 'save' ? 'Saving' : 'Save changes'}</button>
            <button type="button" className="btn" onClick={onDone}>Cancel</button>
          </>
        )}
      </div>

      <fieldset className="field" disabled={Boolean(busy) || working}>
        <legend>Screenshots</legend>
        <ul className="tray-files">
          <li><img src={item.image} alt="Main screenshot" /></li>
          {item.more.map((shot, i) => (
            <li key={shot.name}>
              <img src={shot.url} alt={`Screenshot ${i + 2}`} />
              <button type="button" className="tray-remove" aria-label={`Remove screenshot ${i + 2}`} aria-pressed={removing === shot.name} onClick={() => setRemoving(shot.name)}>
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
        {removing ? (
          <div className="confirm" role="alertdialog" aria-label="Remove this screenshot?">
            <p>Remove screenshot {item.more.findIndex((shot) => shot.name === removing) + 2} from {item.title}?</p>
            <div className="edit-row">
              <button type="button" className="btn small destructive" onClick={async () => { await run('image', () => api.removeImage(item.id, removing)); setRemoving(null); }}>Remove</button>
              <button type="button" className="btn small" ref={keepShotRef} onClick={() => setRemoving(null)}>Keep it</button>
            </div>
          </div>
        ) : (
          <div className="edit-row">
            <button type="button" className="btn small" onClick={() => moreRef.current.click()}>Add more</button>
            {isWebsite && <button type="button" className="btn small" onClick={() => run('image', () => api.retake(item.id))}>Retake</button>}
            {isWebsite && <button type="button" className="btn small" onClick={() => coverRef.current.click()}>Replace main</button>}
          </div>
        )}
        <p className={job?.status === 'failed' ? 'form-error' : 'field-hint'} role="status">
          {working ? <><span className="spinner" aria-hidden="true" /> {job.step}</> : job?.error || 'Changes to screenshots are saved right away.'}
        </p>
        <input ref={moreRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const files = imageFiles(e.target.files); e.target.value = ''; if (files.length) run('image', () => api.addImages(item.id, files)); }} />
        <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => { const [file] = imageFiles(e.target.files); e.target.value = ''; if (file) run('image', () => api.replaceCover(item.id, file)); }} />
      </fieldset>

      {confirming ? (
        <div className="confirm" role="alertdialog" aria-label="Delete this reference?">
          <p>Delete {item.title} with its notes and {item.more.length ? `${item.more.length + 1} screenshots` : 'screenshot'}?</p>
          <div className="edit-row">
            <button type="button" className="btn small destructive" disabled={Boolean(busy)} aria-busy={busy === 'delete'} onClick={async () => { if (await run('delete', () => api.remove(item.id))) onDeleted(); }}>
              {busy === 'delete' ? 'Deleting' : 'Delete reference'}
            </button>
            <button type="button" className="btn small" ref={keepRef} onClick={() => setConfirming(false)}>Keep it</button>
          </div>
        </div>
      ) : (
        <button type="button" className="text-btn destructive" onClick={() => setConfirming(true)}>Delete reference</button>
      )}
    </form>
  );
}
