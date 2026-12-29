import React from 'react';
import Icon from '../components/Icon.jsx';
import { api, useAction } from './api.js';

export const isWorking = (job) => job.status === 'waiting' || job.status === 'running';

// Holds a reference's place in the grid while it's being added.
export default function JobCard({ job }) {
  return (
    <article className="card job" aria-busy="true">
      <div className="thumb"><span className="spinner" aria-hidden="true" /></div>
      <div className="card-body">
        <h3>{job.label}</h3>
        <p className="job-status">{job.step}</p>
      </div>
    </article>
  );
}

// What happened, right under the field it was added from.
export function JobNotices({ jobs, onOpen }) {
  const { busy, error, run } = useAction();
  const working = jobs.filter(isWorking);
  const done = jobs.filter((job) => job.status === 'done');
  const attention = jobs.filter((job) => job.status === 'failed' || job.status === 'warning');
  return (
    <>
      <div className="job-line" role="status">
        {working.length === 1 && <p><span className="spinner" aria-hidden="true" /> Adding {working[0].label}</p>}
        {working.length > 1 && <p><span className="spinner" aria-hidden="true" /> Adding {working.length} references</p>}
        {done.map((job) => (
          <p key={job.id}>Added {job.title}. <button type="button" className="text-btn" onClick={() => onOpen(job.existingId)}>Open it</button></p>
        ))}
      </div>
      {attention.map((job) => (
        <div className="notice" role="alert" key={job.id}>
          <Icon name="alert" />
          <div>
            <strong>{job.label}</strong>
            <p>{job.error}</p>
          </div>
          <div className="edit-row">
            {job.existingId && <button type="button" className="btn small" onClick={() => onOpen(job.existingId)}>Open it</button>}
            {job.status === 'failed' && !job.existingId && (
              <button type="button" className="btn small" disabled={Boolean(busy)} onClick={() => run('retry', () => api.retry(job.id))}>Try again</button>
            )}
            <button type="button" className="btn small quiet" disabled={Boolean(busy)} onClick={() => run('dismiss', () => api.dismiss(job.id))}>Dismiss</button>
          </div>
        </div>
      ))}
      {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}
    </>
  );
}
