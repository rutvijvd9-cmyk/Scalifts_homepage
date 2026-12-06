'use client';

import { useState, type FormEvent } from 'react';
import { submitEnquiry } from '@/lib/api';

export function QuickEnquiryForm({ defaultInterest, sourcePage }: { defaultInterest?: string; sourcePage: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [requirements, setRequirements] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus('Submitting enquiry...');
    try {
      const res = await submitEnquiry({
        formType: 'quick',
        sourcePage,
        name,
        email,
        interest: defaultInterest,
        requirements,
      });
      setStatus(`Enquiry received. Reference: ${res.referenceNumber}`);
      setName('');
      setEmail('');
      setRequirements('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      style={{
        backgroundColor: 'var(--scalifts-sandstone)',
        border: '1px solid var(--scalifts-border)',
        padding: '28px',
        display: 'grid',
        gap: '14px',
        maxWidth: '560px',
      }}
    >
      <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500 }}>
        Discuss {defaultInterest || 'this capability'}
      </h2>

      <label style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
        <span>Your name</span>
        <input
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
        />
      </label>

      <label style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
        <span>Work email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
        />
      </label>

      <label style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
        <span>Requirements</span>
        <textarea
          required
          minLength={5}
          rows={4}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
        />
      </label>

      <button
        type="submit"
        disabled={submitting}
        style={{
          padding: '12px 20px',
          backgroundColor: 'var(--scalifts-navy)',
          color: 'var(--scalifts-ivory)',
          border: 'none',
          cursor: 'pointer',
          fontSize: '14px',
          justifySelf: 'start',
        }}
      >
        {submitting ? 'Sending...' : 'Send Enquiry'}
      </button>

      {status ? (
        <p role="status" aria-live="polite" style={{ margin: 0, fontSize: '14px', color: 'var(--scalifts-bronze)' }}>
          {status}
        </p>
      ) : null}
    </form>
  );
}
