import { SignInLink } from './Entrim';
import { t as tr } from './i18n';
import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  FileText,
  Images,
  LoaderCircle,
  Pencil,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { original, pageImage } from './source';
import { inspectRows, sizeInfo, sizeKey, timeLabel } from './pattern';
import { makeGuide, checkGuide } from './importer';
import { t, lang } from './i18n';

function useSource(key, initial) {
  const [source, set] = useState(initial);
  useEffect(() => {
    let alive = true;
    if (key && !initial)
      original(key)
        .then((x) => {
          if (alive) set(x || false);
        })
        .catch(() => {
          if (alive) set(false);
        });
    return () => {
      alive = false;
    };
  }, [key, initial]);
  return source;
}

function PdfView({ source, start }) {
  const [page, set] = useState(start || 1),
    [url, show] = useState(''),
    [open, toggle] = useState(false);
  useEffect(() => {
    let alive = true;
    if (open) {
      show('');
      pageImage(source.pdf, page)
        .then((x) => {
          if (alive) show(x);
        })
        .catch(() => {
          if (alive) show(false);
        });
    }
    return () => {
      alive = false;
    };
  }, [open, source, page]);
  return (
    <div className="pdf-view">
      <button className="link" onClick={() => toggle(!open)}>
        <FileText />
        {tr(open ? 'Hide original PDF' : 'View original PDF')}
      </button>
      {open && (
        <div className="flow">
          <div className="between">
            <button className="link" disabled={page === 1} onClick={() => set(page - 1)}>
              {tr('Previous')}
            </button>
            <span>
              {tr(page)} / {tr(source.pages)}
            </span>
            <button
              className="link"
              disabled={page === source.pages}
              onClick={() => set(page + 1)}
            >
              {tr('Next')}
            </button>
          </div>
          {url ? (
            <a href={url} download={'page-' + page + '.jpg'}>
              <img className="pdf-page" alt={tr('PDF · ' + page)} src={url} />
            </a>
          ) : url === false ? (
            <small>{tr('Page unavailable')}</small>
          ) : (
            <LoaderCircle className="spin" />
          )}
        </div>
      )}
    </div>
  );
}

export function Profile({ pattern }) {
  const v = pattern.profile;
  if (!pattern.size && !v) return null;
  return (
    <section className="note specs">
      <b>
        {tr(pattern.estimate ? 'Estimated size' : 'Size')} · {tr(pattern.size)}
      </b>
      {v && (
        <>
          <p>
            {tr(v.bust)} · {tr(pattern.hook)} · {tr(pattern.yarn)}
          </p>
          <dl>
            {[
              ['Starting chain', v.chain],
              ['Stitches', v.count],
              ['Center stitch', v.center],
              ['Marker offset', v.offset],
              ['Body rows', v.rows],
            ]
              .filter(([, n]) => n)
              .map(([key, val]) => (
                <div key={key}>
                  <dt>{tr(key)}</dt>
                  <dd>{tr(val)}</dd>
                </div>
              ))}
          </dl>
        </>
      )}
      {!!pattern.conflict && (
        <div className="warning" role="alert">
          <b>{tr('Conflicting row totals')}</b>
          <span>{tr('Size chart')}</span> · {tr(v.rows)}{' '}
          <span>{tr('Written instructions')}</span> · {tr(pattern.conflict)}.
          <p>
            {tr('The guide uses the size chart. Check the fit before starting the edging.')}
          </p>
        </div>
      )}
    </section>
  );
}

export function GuidePhotos({ pattern }) {
  const source = useSource(pattern.sourceId);
  const [zoom, set] = useState('');
  if (!source)
    return source === false ? (
      <small>{tr('Original file unavailable on this device.')}</small>
    ) : null;
  const at = pattern.rows[pattern.row - 1]?.page || 1;
  const items = (pattern.refs || [])
    .filter((r) => r.row === pattern.row || r.row === 0)
    .sort((a, b) => b.row - a.row);
  return (
    <div className="guide-refs">
      {items.length > 0 && (
        <div className="photo-grid">
          {items.map((ref) => {
            const src = source.media?.find((m) => m.id === ref.id)?.url;
            return src ? (
              <button
                key={ref.id}
                onClick={() => set(zoom === src ? '' : src)}
                className={zoom === src ? 'wide' : ''}
              >
                <img src={src} alt={tr(ref.row ? 'Process photo' : 'Finished piece')} />
                <small>
                  {tr(ref.row ? 'Process photo' : 'Finished piece')}
                  {tr(ref.page ? ' · p. ' + ref.page : '')}
                </small>
              </button>
            ) : null;
          })}
        </div>
      )}
      {source.pdf && <PdfView key={at} source={source} start={Math.min(at, source.pages)} />}
    </div>
  );
}

export function SizeOptions({ source, table, size, setTable, setSize }) {
  const { groups, sizes } = sizeInfo(source, table);
  if (!sizes.length) return null;
  return (
    <div className="sizes">
      {groups.length > 1 && (
        <label>
          {tr('Yarn & hook')}
          <select
            value={table}
            onChange={(e) => {
              const n = +e.target.value;
              setTable(n);
              const next = sizeInfo(source, n).sizes;
              if (!next.includes(size)) setSize(next[0]);
            }}
          >
            {groups.map((g, i) => (
              <option key={i} value={i}>
                {tr(g.title)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {tr('Original size')}
        <select value={size || sizes[0]} onChange={(e) => setSize(e.target.value)}>
          {sizes.map((s) => (
            <option key={s} value={s}>
              {tr(s)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function Review({ initial, input, back, commit, library = false }) {
  const [p, set] = useState(initial),
    [busy, work] = useState(''),
    [warning, warn] = useState('');
  const [edited, mark] = useState(false),
    [dismissed, skip] = useState([]);
  const [size, setSize] = useState(p.estimate ? '' : p.size),
    [table, setTable] = useState(p.table || 0);
  const [measurement, measure] = useState(''),
    [edit, choose] = useState(null);
  const src = useSource(initial.sourceId, input);
  const source = src ? { ...src, sizes: p.sizes } : null;
  const local = inspectRows(p.rows);
  const issues = [...(p.issues || []), ...local].filter(
    (x, i, a) => a.findIndex((y) => y.row === x.row) === i && !dismissed.includes(x.row)
  );
  function change(patch) {
    set({ ...p, ...patch });
    mark(true);
  }
  function amend(i, data) {
    const rows = p.rows.map((r, index) =>
      index === i ? { ...r, count: data.count, instruction: data.instruction } : r
    );
    change({
      rows,
      checked: false,
      issues: (p.issues || []).filter((x) => x.row !== i + 1 && x.row !== i + 2),
    });
    skip([]);
    choose(null);
  }
  async function task(title, fn) {
    work(title);
    warn('');
    try {
      await fn();
    } catch (err) {
      warn(err.message || t('Check failed. Try again.'));
    } finally {
      work('');
    }
  }
  function rescale(estimate = '') {
    task('Reading original values', async () => {
      const listed = estimate && sizeInfo(source, table).sizes.includes(sizeKey(estimate));
      const next = await makeGuide(
        source,
        listed ? sizeKey(estimate) : size,
        table,
        listed ? '' : estimate
      );
      setSize(next.estimate ? '' : next.size);
      set({ ...next, sourceId: p.sourceId, name: p.captionOnly ? next.name : p.name });
      mark(true);
      skip([]);
      choose(null);
    });
  }
  async function finish(start) {
    await task('Saving', async () => {
      const save = !library || edited;
      const toSave = { ...p, name: p.name.trim() };
      if (source && !p.sourceId) {
        toSave.sourceId = crypto.randomUUID();
        try {
          await original(toSave.sourceId, 'put', src);
        } catch {
          throw Error(t('Storage is full. Free some browser storage and retry.'));
        }
      }
      commit(toSave, save, start);
    });
  }
  const sizeChanged = source && ((size && size !== p.size) || table !== (p.table || 0));
  return (
    <fieldset className="flow review-form" disabled={!!busy}>
      <label>
        {tr('Pattern name')}
        <input
          maxLength={80}
          value={p.custom ? p.name : tr(p.name)}
          onChange={(e) => change({ name: e.target.value })}
        />
      </label>
      <small>
        {tr(p.rows.length)} <span>{tr('steps')}</span>
        {p.hook && <> · {tr(p.hook)}</>}{p.yarn && <> · {tr(p.yarn)}</>}
      </small>
      {p.video && source?.trackLanguage && (
        <small className="ok">
          {tr('YouTube captions')} · {source.trackLanguage.toUpperCase()}
        </small>
      )}
      {p.video && p.rows.some(row => !row.count) && (
        <small>{tr('A dash means the captions do not confirm a total for this step. Set a target manually if needed.')}</small>
      )}
      {p.approximate && <p className="note">{tr('Photo estimate. Try a swatch before using these stitch counts.')}</p>}
      {(p.estimate || sizeChanged) && (
        <p className="warning" role="status">
          {tr(
            'A simple rescale is not always enough. Check the shaping, armholes, neckline, repeats and corner counts before you start.'
          )}
        </p>
      )}
      {source && <SizeOptions {...{ source, size, table, setTable, setSize }} />}
      {source && (
        <details className="resize">
          <summary>{tr('Scale to a different size')}</summary>
          <p>
            {tr(
              'Use the original sizes above when available. For a custom fit, enter target measurements and gauge. Estimates need a swatch.'
            )}
          </p>
          <input
            value={measurement}
            maxLength={280}
            placeholder={tr('Bust 96 cm, 18 stitches per 10 cm')}
            onChange={(e) => measure(e.target.value)}
          />
          <button
            disabled={!measurement.trim()}
            className="outline"
            onClick={() => rescale(measurement.trim())}
          >
            {tr('Estimate new size')}
          </button>
        </details>
      )}
      {source && !p.captionOnly && (sizeChanged || p.estimate || p.lang !== lang()) && (
        <button className="outline" onClick={() => rescale()}>
          {tr('Reload from original')}
        </button>
      )}
      <Profile pattern={p} />
      <p>{tr(p.notes)}</p>
      {source?.pdf && <PdfView source={source} start={1} />}
      {p.captionOnly ? (
        source && (
          <button className="outline" onClick={() => rescale()}>
            <Sparkles />
            {tr('Retry AI pattern')}
          </button>
        )
      ) : (
        <section className="audit flow">
          <div className="between">
            <h3>{tr('Pattern check')}</h3>
            <button
              className="link"
              onClick={() =>
                task('Checking rows', async () => {
                  const result = await checkGuide(p.rows);
                  set({ ...p, issues: result, checked: true });
                  skip([]);
                })
              }
            >
              <Sparkles />
              {tr('Run AI check')}
            </button>
          </div>
          <small>
            {tr(p.checked ? 'AI and count checks complete' : 'Local count check complete')}
          </small>
          {issues.length === 0 && (
            <b className="ok">
              <Check />
              {tr(
                dismissed.length ? 'All suggestions reviewed' :
                  p.rows.some(row => !row.count) ? 'Some stitch totals are unknown. Check those steps manually.' : 'No inconsistencies detected'
              )}
            </b>
          )}
          {issues.map((x) => (
            <article className="problem" key={x.row}>
              <b>
                {tr(p.video ? 'Step ' : 'Row ')}
                {tr(x.row - 1)} → {tr(x.row)} · {tr(x.origin)}
              </b>
              <p>{tr(x.reason)}</p>
              <p>
                {tr(p.rows[x.row - 1].count)} → {tr(x.count)} <span>{tr('stitches')}</span>
              </p>
              <p>{tr(x.instruction)}</p>
              <div className="actions">
                <button className="outline" onClick={() => amend(x.row - 1, x)}>
                  {tr('Apply repair')}
                </button>
                <button className="link" onClick={() => skip([...dismissed, x.row])}>
                  {tr('Keep original')}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
      {source && p.refs?.length > 0 && (
        <details className="photo-map">
          <summary>
            <Images />
            {tr('Reference photos · ')}
            {tr(p.refs.length)}
          </summary>
          <small>{tr('Check which row each photo belongs to.')}</small>
          {p.refs.map((ref, i) => (
            <div className="map-line" key={ref.id}>
              <img
                alt={tr('Photo ' + (i + 1))}
                src={source.media.find((r) => r.id === ref.id)?.url}
              />
              <div>
                <small>{tr(ref.hint)}</small>
                <select
                  aria-label={tr('Photo ' + (i + 1))}
                  value={ref.row}
                  onChange={(e) =>
                    change({
                      refs: p.refs.map((a, j) =>
                        i === j ? { ...a, row: +e.target.value } : a
                      ),
                    })
                  }
                >
                  <option value="0">{tr('Finished piece')}</option>
                  {p.rows.map((r, n) => (
                    <option key={n} value={n + 1}>
                      {tr(t('Row'))} {tr(n + 1)}
                    </option>
                  ))}
                  <option value="-1">{tr('Hide photo')}</option>
                </select>
              </div>
            </div>
          ))}
        </details>
      )}
      <div className="review">
        {p.rows.map((r, i) => (
          <button key={i} onClick={() => choose({ ...r, index: i })}>
            <b>{tr(i + 1)}</b>
            <p>{p.video && r.seconds > 0 && <strong>{timeLabel(r.seconds)} · </strong>}{tr(r.instruction)}</p>
            <small>
              {tr(r.count || '–')} <span>{tr('sts')}</span> <Pencil size={12} />
            </small>
          </button>
        ))}
      </div>
      {edit && (
        <section className="flow note">
          <label>
            {tr(p.video ? 'Step ' : 'Row ')}
            {tr(edit.index + 1)}
            <textarea
              rows={4}
              value={p.custom ? edit.instruction : tr(edit.instruction)}
              onChange={(e) => choose({ ...edit, instruction: e.target.value })}
            />
          </label>
          <label>
            {tr('Stitches')}
            <input
              type="number"
              min="0"
              max="5000"
              value={edit.count}
              onChange={(e) => choose({ ...edit, count: e.target.value })}
            />
          </label>
          <div className="actions">
            <button className="link" onClick={() => choose(null)}>
              {tr('Cancel')}
            </button>
            <button
              className="outline"
              disabled={
                !edit.instruction.trim() ||
                edit.count === '' ||
                !Number.isInteger(+edit.count) ||
                +edit.count < 0 ||
                +edit.count > 5000
              }
              onClick={() => amend(edit.index, { ...edit, count: +edit.count })}
            >
              {tr('Save changes')}
            </button>
          </div>
        </section>
      )}
      {warning && (
        <p className="warning" role="alert">
          {tr(warning)}
          {warning === t('Sign in to use HookSync.') && <SignInLink />}
        </p>
      )}
      {busy && (
        <b className="ok" role="status">
          <LoaderCircle className="spin" />
          {tr(busy)}
        </b>
      )}
      {sizeChanged && <small>{tr('Reload the chosen size before saving.')}</small>}
      {!!issues.length && <small>{tr('Review each suggestion before saving.')}</small>}
      <div className="review-actions">
        {back && (
          <button className="link" onClick={back}>
            {tr('Back')}
          </button>
        )}
        <button
          className="outline"
          disabled={!p.name.trim() || !!edit || !!issues.length || !!sizeChanged}
          onClick={() => {
            mark(true);
            finish(false);
          }}
        >
          {tr(library ? 'Save copy' : 'Save pattern')}
        </button>
        <button
          className="primary"
          disabled={!p.name.trim() || !!edit || !!issues.length || !!sizeChanged}
          onClick={() => finish(true)}
        >
          {tr(library && !edited ? 'Start project' : 'Save & start')}
          <ArrowRight />
        </button>
      </div>
    </fieldset>
  );
}
