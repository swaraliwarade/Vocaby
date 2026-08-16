import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Pill, EmptyState } from '@/components/ui';

const STEPS = [
  'PDF uploaded',
  'Text extracted (pdf-parse)',
  'Chunked — 500 tokens / 50 overlap',
  'Embedded — text-embedding-3',
  'Stored — pgvector / local',
  'Searched — cosine, top 5',
  'Answered — tutor + context',
];

export default function Library() {
  const { state, loading } = useVocaby();
  const router = useRouter();
  const [docs, setDocs] = useState([]);
  const [textbook, setTextbook] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0); // 0..STEPS.length during processing
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      setDocs(data.docs || []);
    } catch {
      /* offline */
    }
    try {
      const res = await fetch('/api/ai/status');
      const data = await res.json();
      if (data.rag && data.rag.textbook) setTextbook(data.rag.textbook);
    } catch {
      /* offline */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  async function upload(file) {
    if (!file || busy) return;
    if (!/\.pdf$/i.test(file.name)) {
      setError('Please upload a PDF file.');
      return;
    }
    setError('');
    setBusy(true);
    setProgress(1);
    // The server does extract → chunk → embed → store in one pass; reveal the
    // pipeline steps as it works so the process is visible (not faked numbers).
    const reveal = setInterval(() => setProgress((p) => Math.min(p + 1, STEPS.length - 1)), 450);
    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf', 'X-Filename': file.name },
        body: file,
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Upload failed');
      setProgress(STEPS.length);
      await new Promise((r) => setTimeout(r, 350));
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      clearInterval(reveal);
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('Remove this document from your library?')) return;
    await fetch('/api/documents', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    load();
  }

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  return (
    <Layout active="/library">
      <div className="row between wrap">
        <div>
          <h1 className="page-title">📄 Library</h1>
          <p className="page-sub">
            Upload PDFs — Vocaby extracts, chunks, embeds and searches them alongside your lessons.
          </p>
        </div>
        <Pill>{docs.length} {docs.length === 1 ? 'document' : 'documents'}</Pill>
      </div>

      {/* Upload dropzone */}
      <div
        className="card mt24"
        style={{
          borderStyle: 'dashed',
          borderColor: drag ? 'var(--primary)' : 'var(--border)',
          background: drag ? 'var(--primary-soft)' : 'var(--surface-2)',
          textAlign: 'center',
          padding: 40,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) upload(f);
        }}
        onClick={() => inputRef.current && inputRef.current.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files && e.target.files[0];
            if (f) upload(f);
            e.target.value = '';
          }}
        />
        {busy ? (
          <>
            <div style={{ fontSize: 40 }}>⚙️</div>
            <b className="mt16" style={{ display: 'block' }}>Processing your PDF…</b>
            <div className="progress mt16" style={{ maxWidth: 420, margin: '16px auto 0' }}>
              <div className="progress-fill" style={{ width: `${(progress / STEPS.length) * 100}%` }} />
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 40 }}>📤</div>
            <b className="mt16" style={{ display: 'block' }}>Drop a PDF here, or click to browse</b>
            <p className="soft small mt8">Max 12 MB · text PDFs (scanned images need OCR)</p>
          </>
        )}
      </div>

      {error && (
        <div className="feedback-banner incorrect mt16">
          <b>❌ {error}</b>
        </div>
      )}

      {/* Pipeline status */}
      {(busy || progress >= STEPS.length) && (
        <div className="card mt24">
          <b>RAG pipeline</b>
          <div className="mt16">
            {STEPS.map((s, i) => {
              const done = busy ? i < progress : i < STEPS.length;
              const active = busy && i === progress;
              return (
                <div key={s} className="row mb8" style={{ opacity: done ? 1 : 0.45 }}>
                  <span style={{ width: 26, color: 'var(--success)', fontWeight: 800 }}>
                    {busy && active ? '…' : done ? '✓' : '○'}
                  </span>
                  <span className="small">{s}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Built-in textbook */}
      {textbook && (
        <div className="card mt24">
          <div className="row between wrap">
            <div className="row">
              <div style={{ fontSize: 26 }}>📖</div>
              <div>
                <b>German Wikibook</b>
                <div className="soft small">
                  Built-in textbook · {textbook.sections} sections · ~{textbook.tokens.toLocaleString()} tokens ·{' '}
                  ~{textbook.chunks} chunks
                </div>
              </div>
            </div>
            <div className="row">
              <Pill tone="mint">Always searched ✓</Pill>
              <a className="btn sm ghost" href="/textbooks/German_Wikibook.pdf" download>
                Download PDF
              </a>
            </div>
          </div>
          <p className="soft small mt8">
            The full German Wikibook (399 pages) is bundled with Vocaby and indexed into the same vector
            store as your lessons — the tutor cites it as <i>“German Wikibook — Lesson 1.01: Wie heißt du?”</i>
            when an answer comes from the book.
          </p>
        </div>
      )}

      {/* Documents */}
      {docs.length > 0 ? (
        <div className="mt24">
          {docs.map((d) => (
            <div key={d.id} className="card hoverable mb16">
              <div className="row between wrap">
                <div className="row">
                  <div style={{ fontSize: 26 }}>📕</div>
                  <div>
                    <b>{d.filename}</b>
                    <div className="soft small">
                      {d.pageCount} pages · {d.tokenCount.toLocaleString()} tokens · {d.chunkCount} chunks ·{' '}
                      {(d.size / 1024).toFixed(0)} KB · {new Date(d.uploadedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="row">
                  <Pill tone="mint">Indexed ✓</Pill>
                  <button className="btn sm ghost" onClick={() => remove(d.id)} style={{ color: 'var(--danger)' }}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          <div className="card flat mt16" style={{ background: 'var(--accent-soft)', padding: 14 }}>
            <p className="small" style={{ color: '#33508c' }}>
              💡 Now ask the <Link href="/tutor" style={{ fontWeight: 800 }}>AI tutor</Link> a question about this
              document — it retrieves the top 5 matching chunks (cosine similarity) and answers with citations.
            </p>
          </div>
        </div>
      ) : (
        !busy && (
          <div className="card mt24">
            <EmptyState
              emoji="🗂️"
              text="No documents yet"
              sub="Upload a PDF (e.g. a German lesson handout or travel guide) and the tutor will answer questions about it with sources."
            />
          </div>
        )
      )}
    </Layout>
  );
}
