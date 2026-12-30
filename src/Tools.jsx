import { useMemo, useState } from 'react';
import { t as tr } from './i18n';
import { Calculator, History, RotateCcw } from 'lucide-react';
import {
  stitchWeights,
  estimateMeters,
  meterageToSkeins,
  estimateWeight,
} from './yarn';
import { journalLabel } from './journal';

const stitchNames = {
  sc: 'Single crochet',
  hdc: 'Half double crochet',
  dc: 'Double crochet',
  tr: 'Treble crochet',
};

// Yarn and materials calculator: estimate meters, skeins and grams from gauge
// and dimensions. Works in the current project, or standalone from the tools.
export function YarnCalculator({ project }) {
  const rowsData = project?.rows || [];
  const [mode, setMode] = useState('gauge');
  const [width, setWidth] = useState('');
  const [length, setLength] = useState('');
  const [stitches, setStitches] = useState('');
  const [stitch, setStitch] = useState('dc');
  const [skein, setSkein] = useState('170');
  const [grams, setGrams] = useState('100');
  const factor = stitchWeights.find((s) => s.id === stitch)?.factor || 1;
  const meters = useMemo(
    () =>
      estimateMeters({
        rows: mode === 'pattern' ? rowsData : [],
        widthCm: mode === 'gauge' ? width : 0,
        lengthCm: mode === 'gauge' ? length : 0,
        stitches: mode === 'pattern' ? 0 : stitches,
        stitchFactor: factor,
      }),
    [mode, rowsData, width, length, stitches, factor]
  );
  const skeins = meterageToSkeins(meters, skein);
  const weight = estimateWeight(meters, grams);
  const rowTotal = rowsData.reduce(
    (n, r) => n + (Number(r.count) || 0) * (Number(r.repeat) || 1),
    0
  );
  return (
    <div className="flow yarn-calc">
      <div className="options">
        {[
          ['gauge', 'By size and gauge'],
          ['pattern', 'By pattern rows'],
        ].map(([id, name]) => (
          <button
            key={id}
            className={mode === id ? 'primary' : 'outline'}
            onClick={() => setMode(id)}
          >
            {tr(name)}
          </button>
        ))}
      </div>
      {mode === 'gauge' ? (
        <>
          <label>
            {tr('Width, cm')}
            <input type="number" min="0" inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} />
          </label>
          <label>
            {tr('Length, cm')}
            <input type="number" min="0" inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} />
          </label>
          <label>
            {tr('Stitch')}
            <select value={stitch} onChange={(e) => setStitch(e.target.value)}>
              {stitchWeights.map((s) => (
                <option key={s.id} value={s.id}>
                  {tr(stitchNames[s.id] || s.id)}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <p>
          {tr('Uses the stitch totals of the open pattern.')}{' '}
          {rowTotal ? (
            <b>
              {tr(rowTotal)} {tr('stitches')}
            </b>
          ) : (
            tr('This pattern has no stitch totals yet.')
          )}
        </p>
      )}
      <label>
        {tr('Yarn per skein, m')}
        <input type="number" min="1" inputMode="numeric" value={skein} onChange={(e) => setSkein(e.target.value)} />
      </label>
      <label>
        {tr('Yarn weight, m per 100 g')}
        <input type="number" min="1" inputMode="numeric" value={grams} onChange={(e) => setGrams(e.target.value)} />
      </label>
      {meters ? (
        <section className="note">
          <b>{tr('Estimated yarn')}</b>
          <p>
            {tr(meters)} m · {tr(skeins || 1)} {tr('skeins')} · {tr(weight || 0)} {tr('g')}
          </p>
          <small>{tr('Includes a 12% margin for ends and tension.')}</small>
        </section>
      ) : (
        <p className="warning">{tr('Enter the size or choose a pattern with stitch totals.')}</p>
      )}
    </div>
  );
}

// Project journal: shows saved snapshots and restores the chosen one.
export function Journal({ project, restore }) {
  const journal = project?.journal || [];
  return (
    <div className="flow journal">
      {journal.length === 0 && (
        <p>{tr('No saved states yet. They appear as you knit and change the project.')}</p>
      )}
      {journal.map((snap, i) => (
        <article key={snap.at + ':' + i} className="problem">
          <b>
            {tr(journalLabel(snap))}
            {snap.stitch ? ' · ' + tr(snap.stitch) + ' ' + tr('sts') : ''}
          </b>
          <small>{new Date(snap.at).toLocaleString()}</small>
          <p>
            {[snap.hook, snap.yarn, snap.notes].filter(Boolean).join(' · ') || tr('No notes')}
          </p>
          <button className="outline" onClick={() => restore(snap)}>
            <RotateCcw size={14} /> {tr('Restore this state')}
          </button>
        </article>
      ))}
    </div>
  );
}
