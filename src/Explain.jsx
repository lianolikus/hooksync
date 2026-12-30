import { useState } from 'react';
import { t as tr } from './i18n';
import { Sparkles, LoaderCircle, X } from 'lucide-react';
import { explainRow } from './importer';

// "Explain this row": the maker selects or pastes an unclear line and gets
// plain-word steps plus the stitch arithmetic for one repeat and the row.
export function ExplainRow({ row, index, close }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [issue, warn] = useState('');
  const [text, setText] = useState(row || '');
  async function run() {
    if (busy || !text.trim()) return;
    setBusy(true);
    warn('');
    try {
      setResult(await explainRow(text, 'Row ' + (index || '') + '. Pattern language: ' + (document.documentElement.lang || 'en')));
    } catch (err) {
      warn(err.message || tr('Check failed. Try again.'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flow explain-row">
      <label>
        {tr('Explain this row')}
        <textarea rows={3} value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
      </label>
      {!result && (
        <button className="outline" disabled={busy || !text.trim()} onClick={run}>
          {busy ? <LoaderCircle className="spin" /> : <Sparkles />}
          {tr('Explain this row')}
        </button>
      )}
      {issue && (
        <p className="warning" role="alert">
          {tr(issue)}
        </p>
      )}
      {result && (
        <>
          <p>{tr(result.explanation)}</p>
          {result.steps.length > 0 && (
            <>
              <h4>{tr('Step by step')}</h4>
              <ol>
                {result.steps.map((s, i) => (
                  <li key={i}>{tr(s)}</li>
                ))}
              </ol>
            </>
          )}
          {result.stitches && (
            <section className="note">
              <b>{tr('Stitch count')}</b>
              <p>{tr(result.stitches)}</p>
            </section>
          )}
          <div className="actions">
            <button className="link" onClick={() => setResult(null)}>
              {tr('Explain again')}
            </button>
            <button className="primary" onClick={close}>
              {tr('Done')}
            </button>
          </div>
        </>
      )}
      {!result && close && (
        <button className="link" onClick={close}>
          <X size={14} /> {tr('Cancel')}
        </button>
      )}
    </div>
  );
}
