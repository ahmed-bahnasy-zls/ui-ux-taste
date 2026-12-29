// Talks to the local API in server/plugin.mjs. Only `npm run dev` has it, so
// everything that changes the library is hidden on the published site.
import { useCallback, useEffect, useState } from 'react';
import { library, libraryFromServer } from '../data/index.js';

export const LOCAL = import.meta.env.DEV;

async function call(method, path, body) {
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(`/api/taste${path}`, {
      method,
      headers: { 'x-taste': '1', ...(body && !isForm && { 'content-type': 'application/json' }) },
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('The gallery is not running. Start it with npm run dev.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'That did not work. Try again.');
  return data;
}

const form = (files, url) => {
  const data = new FormData();
  if (url) data.append('url', url);
  for (const file of files) data.append('files', file, file.name || 'screenshot.png');
  return data;
};
const ref = (id) => `/references/${encodeURIComponent(id)}`;

export const api = {
  add: ({ url, files = [] }) => call('POST', '/references', form(files, url)),
  save: (id, entry) => call('PUT', ref(id), entry),
  remove: (id) => call('DELETE', ref(id)),
  addImages: (id, files) => call('POST', `${ref(id)}/images`, form(files)),
  removeImage: (id, name) => call('DELETE', `${ref(id)}/images/${encodeURIComponent(name)}`),
  replaceCover: (id, file) => call('PUT', `${ref(id)}/cover`, form([file])),
  retake: (id) => call('POST', `${ref(id)}/retake`),
  writeNotes: (id) => call('POST', `${ref(id)}/notes`),
  retry: (job) => call('POST', `/jobs/${job}/retry`),
  dismiss: (job) => call('DELETE', `/jobs/${job}`),
  publish: () => call('POST', '/publish'),
};

const EMPTY = { library, jobs: [], changes: { added: [], updated: [], removed: [] } };

// The library, what's being added right now, and what the live site doesn't have yet.
// Locally all three follow the files on disk, whoever changes them.
export function useStudio() {
  const [state, setState] = useState(EMPTY);
  useEffect(() => {
    if (!LOCAL) return undefined;
    const update = (next) => setState({ ...next, library: libraryFromServer(next.library) });
    call('GET', '/state').then(update, () => {});
    import.meta.hot?.on('taste:state', update);
    return () => import.meta.hot?.off('taste:state', update);
  }, []);
  return state;
}

// Runs one action at a time and keeps its error message for the screen.
export function useAction() {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const run = useCallback(async (name, work) => {
    setBusy(name);
    setError('');
    try {
      await work();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(null);
    }
  }, []);
  return { busy, error, run, setError };
}

export const isEditable = (el) => Boolean(el?.closest?.('input, textarea, [contenteditable="true"]'));
export const imageFiles = (list) => [...(list || [])].filter((f) => f.type.startsWith('image/'));

const LINK = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i;
// Every link in the text, or nothing if it's anything other than links.
export function linksIn(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  return words.length && words.every((w) => LINK.test(w)) ? [...new Set(words)] : [];
}
