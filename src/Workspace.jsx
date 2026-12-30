import { t as tr } from './i18n';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Ellipsis,
  FolderOpen,
  LayoutGrid,
  LifeBuoy,
  List,
  Mic,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Square,
  Trash2,
  Volume2,
  X,
  Play,
  History,
  MessageCircleQuestion,
  Calculator,
  Users,
} from 'lucide-react';
import { patterns, defaults, readState, run, expand } from './core';
import { Art, Logo, Rays } from './Art';
import { Review, Profile, GuidePhotos } from './Review';
import { original, copyGuestFiles, picture } from './source';
import { AccountPanel } from './Account';
import { workspaceKey } from './session';
import { timeLabel } from './pattern';
import { lang, switchLanguage, languages, t } from './i18n';
import { Entrim } from './Entrim';
import { Assist } from './Assist';
import { Hands, useHands } from './Hands';
import { ExplainRow } from './Explain';
import { Journal, YarnCalculator } from './Tools';
import { Social } from './Social';
import { pushSnapshot, restoreSnapshot } from './journal';

const nav = [
  ['Workspace', LayoutGrid],
  ['My projects', FolderOpen],
  ['Patterns', BookOpen],
  ['Stitch rescue', LifeBuoy],
  ['Community', Users],
];
const tools = [
  ['rescue', 'Stitch rescue', 'Spot mistakes and find the smallest fix.'],
  ['import', 'Import pattern', 'Turn photos, PDFs or YouTube videos into steps.'],
  ['generate', 'Generate pattern', 'Describe your idea and create a custom guide.'],
  ['yarn', 'Yarn calculator', 'Estimate yarn, skeins and weight for your project.'],
];
const titles = {
  rescue: 'Stitch rescue',
  import: 'Import pattern',
  generate: 'Generate pattern',
  yarn: 'Yarn calculator',
  journal: 'Project journal',
  explain: 'Explain this row',
  new: 'New project',
  manual: 'Blank project',
  hands: 'Hands-free mode',
  settings: 'Settings',
  account: 'HookSync',
  reset: 'Reset stitches?',
  remove: 'Delete project?',
  forget: 'Delete pattern?',
  edit: 'Edit project',
  row: 'Edit current row',
  pattern: 'Pattern preview',
  help: 'Getting started',
};
const progress = (p) =>
  p.done
    ? 100
    : Math.floor(
        (100 *
          (p.row -
            1 +
            (p.rows[p.row - 1].count ? Math.min(1, p.stitch / p.rows[p.row - 1].count) : 0))) /
          p.rows.length
      );

function Modal({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    // showModal() focuses the first focusable control (the Close button), which
    // overrides autoFocus. Prefer the dialog's main input when it has one.
    d.querySelector('[data-autofocus]')?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      d.close();
      document.body.style.overflow = '';
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={tr(title)}
    >
      <div className="inside">
        <div className="modal-head">
          <h2>{tr(title)}</h2>
          <button className="icon" onClick={close} aria-label={tr('Close')}>
            <X />
          </button>
        </div>
        {tr(children)}
      </div>
    </dialog>
  );
}

function Counter({ p, action, modal, hands }) {
  const target = p.rows[p.row - 1].count;
  return (
    <section className="counter card">
      <div className="between">
        <h3>{tr('Stitch counter')}</h3>
        <button
          className="icon"
          aria-label={tr('Reset stitches')}
          title={tr('Reset stitches')}
          onClick={() => modal('reset')}
        >
          <RotateCcw />
        </button>
      </div>
      <div className="numbers">
        <button
          disabled={!p.stitch}
          aria-label={tr('Subtract stitch')}
          onClick={() => action('minus')}
        >
          <Minus />
        </button>
        <div className={p.stitch > 999 ? 'large-num' : ''}>
          <strong aria-live="polite">{tr(p.stitch)}</strong>
          <small>{tr(target ? 'of ' + target + ' stitches' : 'stitches')}</small>
        </div>
        <button
          className="plus"
          aria-label={tr('Add stitch')}
          disabled={target > 0 && p.stitch >= target}
          onClick={() => action('plus')}
        >
          <Plus />
        </button>
      </div>
      <div className="row-nav">
        <button
          disabled={p.row === 1}
          aria-label={tr(p.video ? 'Previous step' : 'Previous row')}
          onClick={() => action('row', p.row - 1)}
        >
          <ChevronLeft />
        </button>
        <span>
          {tr(p.video ? 'Step ' : 'Row ')}
          <b>{tr(p.row)}</b>
          {tr(' of ')}
          {tr(p.rows.length)}
        </span>
        <button
          aria-label={tr(p.row === p.rows.length ? 'Finish project' : p.video ? 'Next step' : 'Next row')}
          title={tr(p.row === p.rows.length ? 'Finish project' : p.video ? 'Next step' : 'Next row')}
          onClick={() => action('next')}
        >
          {p.row === p.rows.length ? <Check /> : <ChevronRight />}
        </button>
      </div>
      <button
        className={hands.active ? 'listening full' : 'mic full'}
        onClick={() => (hands.active ? hands.stop() : modal('hands'))}
      >
        {hands.active ? (
          <>
            <Square />
            {tr('Stop listening')}
          </>
        ) : (
          <>
            <Mic />
            {tr('Hands-free mode')}
          </>
        )}
      </button>
      {hands.session.issue && <small role="alert">{tr(hands.session.issue)}</small>}
    </section>
  );
}

function Editor({ mode, p, save }) {
  const row = p?.rows[p.row - 1],
    isRow = mode === 'row',
    fresh = mode === 'manual';
  const [form, set] = useState(
    isRow
      ? { ...row }
      : {
          name: fresh ? '' : p.name,
          hook: fresh ? '' : p.hook,
          yarn: fresh ? '' : p.yarn,
          notes: fresh ? '' : p.notes,
          amount: 20,
          count: 24,
        }
  );
  const [issue, warn] = useState('');
  const field = (k) => ({
    value: form[k] ?? '',
    onChange: (e) => set({ ...form, [k]: e.target.value }),
  });
  function submit(e) {
    e.preventDefault();
    if (!(isRow ? form.instruction : form.name).trim())
      return warn(isRow ? 'Enter a row instruction.' : 'Give this project a name.');
    if (isRow)
      return save({
        ...form,
        count: +form.count,
        instruction: form.instruction.trim(),
      });
    const { name, hook, yarn, notes } = form;
    const data = { name: name.trim(), hook, yarn, notes };
    if (fresh) {
      data.kind = 'yarn';
      data.rows = expand([
        {
          count: +form.count,
          repeat: +form.amount,
          instruction:
            'Follow your pattern for this row. Use Edit row to add instructions or change the stitch target.',
        },
      ]);
    }
    save(data);
  }
  return (
    <form className="flow" onSubmit={submit}>
      {isRow ? (
        <label>
          {tr(p.video ? 'Step ' : 'Row ')}
          {tr(p.row)}
          {tr(' instructions')}
          <textarea rows={5} {...field('instruction')} maxLength={2000} />
        </label>
      ) : (
        <>
          <label>
            {tr('Project name')}
            <input {...field('name')} placeholder={tr('Weekend scarf')} maxLength={80} />
          </label>
          <div className="split">
            <label>
              {tr('Hook')}
              <input {...field('hook')} placeholder={tr('4.5 mm')} maxLength={40} />
            </label>
            <label>
              {tr('Yarn')}
              <input {...field('yarn')} placeholder={tr('Cotton')} maxLength={60} />
            </label>
          </div>
        </>
      )}
      {(fresh || isRow) && (
        <div className="split">
          {fresh && (
            <label>
              {tr('Number of rows')}
              <input required type="number" min="1" max="600" {...field('amount')} />
            </label>
          )}
          <label>
            {tr('Stitches per row')}
            <input type="number" required min="0" max="5000" {...field('count')} />
          </label>
        </div>
      )}
      {isRow && (
        <small>
          {tr(
            'Use 0 for a step without a stitch target. Lowering a target also caps the current count.'
          )}
        </small>
      )}
      {!isRow && (
        <label>
          {tr('Notes')}
          <textarea
            rows={3}
            {...field('notes')}
            placeholder={tr('Materials, size or reminders…')}
            maxLength={3000}
          />
        </label>
      )}
      {issue && (
        <div className="warning" role="alert">
          {tr(issue)}
        </div>
      )}
      <button className="primary full">
        {tr(fresh ? 'Create project' : 'Save changes')} <ArrowRight />
      </button>
    </form>
  );
}

function Shelf({ items, open, remove, projects = false }) {
  return (
    <div className="shelf">
      {items.map((item) => (
        <div className="tile card" key={item.id}>
          <button className="tile-main" onClick={() => open(item)}>
            <span className={'cover ' + item.kind}>
              <Art kind={item.kind} />
            </span>
            <span>
              <b>{tr(item.name)}</b>
              <small>
                {tr(
                  projects
                    ? item.done
                      ? 'Completed'
                      : (item.video ? 'Step ' : 'Row ') + item.row + ' of ' + item.rows.length
                    : (item.level || 'My pattern') + ' · ' + item.rows.length + ' steps'
                )}
              </small>
            </span>
          </button>
          {(projects || item.custom) && remove ? (
            <button
              aria-label={tr('Delete ' + item.name)}
              className="icon"
              onClick={() => remove(item)}
            >
              <Trash2 />
            </button>
          ) : (
            <ChevronRight />
          )}
        </div>
      ))}
    </div>
  );
}

function Guide({ p, action, modal, go, hands, addPhoto }) {
  const [all, setAll] = useState(false);
  const current = p.rows[p.row - 1];
  return (
    <>
      <button className="back" onClick={() => go('Workspace')}>
        <ArrowLeft />
        {tr('Workspace')}
      </button>
      <div className="heading">
        <h1>{tr(p.name)}</h1>
        <button className="outline" onClick={() => modal('edit')}>
          <Pencil />
          {tr('Edit project')}
        </button>
      </div>
      <div className="grid guide">
        <section className="card instructions flow">
          <div className="between">
            <span className="tag">
              {tr(p.video ? 'Step ' : 'Row ')}
              {tr(p.row)}
              {tr(' of ')}
              {tr(p.rows.length)}
            </span>
            <button className="link" onClick={() => setAll(!all)}>
              <List />
              {tr(p.video ? (all ? 'Hide steps' : 'All steps') : (all ? 'Hide rows' : 'All rows'))}
            </button>
          </div>
          <div className="track">
            <div style={{ width: progress(p) + '%' }} />
          </div>
          {all && (
            <div className="review">
              {p.rows.map((r, i) => (
                <button
                  key={i}
                  className={i === p.row - 1 ? 'selected' : ''}
                  onClick={() => {
                    if (i !== p.row - 1) action('row', i + 1);
                    setAll(false);
                  }}
                >
                  <b>{tr(i + 1)}</b>
                  <p>{p.video && r.seconds > 0 && <strong>{timeLabel(r.seconds)} · </strong>}{tr(r.instruction)}</p>
                  <small>
                    {tr(r.count || '–')}
                    {tr(' sts')}
                  </small>
                </button>
              ))}
            </div>
          )}
          <h2>{tr(p.done ? 'Project complete!' : (p.video ? 'Step ' : 'Row ') + p.row)}</h2>
          <p className="step">
            {tr(
              p.done ? 'Your finished project is saved in My projects.' : current.instruction
            )}
          </p>
          {p.sourceId && <GuidePhotos key={p.sourceId} pattern={p} />}
          {!p.done && (
            <>
              <div className="actions">
                <button className="link" onClick={() => action('read')}>
                  <Volume2 />
                  {tr('Read aloud')}
                </button>
                <button className="link muted" onClick={() => modal('row')}>
                  <Pencil />
                  {tr(p.video ? 'Edit step' : 'Edit row')}
                </button>
              </div>
              <div className="actions">
                <button className="link" onClick={() => modal('explain')}>
                  <MessageCircleQuestion size={16} />
                  {tr('Explain this row')}
                </button>
                <button className="link" onClick={() => modal('journal')}>
                  <History size={16} />
                  {tr('Journal')}
                </button>
                <button className="link" onClick={() => modal('yarn')}>
                  <Calculator size={16} />
                  {tr('Yarn calculator')}
                </button>
              </div>
              <div className="actions">
                <button
                  className="outline"
                  disabled={p.row === 1}
                  onClick={() => action('row', p.row - 1)}
                >
                  <ChevronLeft />
                  {tr('Previous')}
                </button>
                <button className="primary" onClick={() => action('next')}>
                  {tr(p.row === p.rows.length ? 'Finish project' : p.video ? 'Next step' : 'Next row')}
                  <ArrowRight />
                </button>
              </div>
            </>
          )}
          {p.done && (
            <button className="outline" onClick={() => action('row', p.row)}>
              {tr(p.video ? 'Reopen last step' : 'Reopen last row')}
            </button>
          )}
        </section>
        {!p.done && <Counter {...{ p, action, modal, hands }} />}
      </div>
      <section className="card details flow">
        <div className="between">
          <h3>{tr('Project notes')}</h3>
          <button className="link" onClick={() => modal('rescue')}>
            <LifeBuoy />
            {tr('Stitch rescue')}
          </button>
        </div>
        <p>{tr([p.hook, p.yarn].filter(Boolean).join('  ·  '))}</p>
        <Profile pattern={p} />
        {p.approximate && <small>{tr('Photo estimate. Try a swatch before using these stitch counts.')}</small>}
        <p>{tr(p.notes || 'Add materials or notes in Edit project.')}</p>
        <div className="flow progress-photo">
          {p.progressPhoto && (
            <img src={p.progressPhoto} alt={tr('Progress photo')} style={{ maxWidth: '100%', borderRadius: 12 }} />
          )}
          <label className="outline" style={{ cursor: 'pointer' }}>
            {tr('Add progress photo')}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                if (e.target.files?.[0]) addPhoto(e.target.files[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {p.video && (
          <a
            className="link"
            target="_blank"
            rel="noreferrer"
            href={
              'https://www.youtube.com/watch?v=' +
              p.video +
              (current.seconds ? '&t=' + current.seconds + 's' : '')
            }
          >
            <Play />
            {tr('Open YouTube tutorial')}{current.seconds > 0 ? ' · ' + timeLabel(current.seconds) : ''}
          </a>
        )}
      </section>
    </>
  );
}

export default function Workspace({ account }) {
  const storageKey = workspaceKey(account);
  const [state, setState] = useState(() => readState(storageKey));
  const [guest] = useState(() => account.signedIn ? readState() : null);
  const guestItems = [...(guest?.projects || []), ...(guest?.saved || [])];
  const isStarter = x => x.id === 'example' && JSON.stringify(x) === JSON.stringify(defaults.projects[0]);
  const canCopy = !state.copiedGuest && guestItems.some(x => !isStarter(x));
  async function copyGuest() {
    const items = guestItems.filter(x => !isStarter(x));
    const files = await copyGuestFiles(items);
    const ids = new Map(items.map(x => [x.id, crypto.randomUUID()]));
    const copy = x => ({ ...x, id: ids.get(x.id), sourceId: files.get(x.sourceId) });
    const projects = [...guest.projects.filter(x => !isStarter(x)).map(copy),
      ...state.projects.filter(x => !ids.has('example') || !isStarter(x))];
    const next = {
      ...state,
      active: ids.get(guest.active) || (projects.some(x => x.id === state.active) ? state.active : projects[0]?.id),
      projects,
      saved: [...guest.saved.map(copy), ...state.saved], copiedGuest: true,
    };
    localStorage.setItem(storageKey, JSON.stringify(next));
    hands.stop();
    setState(next);
  }
  const setup = new URLSearchParams(location.search).get('setup');
  const [page, setPage] = useState('Workspace'),
    [dialog, modal] = useState(() =>
      setup === 'entrim' ? 'settings' : ['generate', 'import', 'rescue'].includes(setup) ? setup : ''
    ),
    [item, pick] = useState(null);
  const [search, setSearch] = useState(''),
    [menu, setMenu] = useState(false),
    [storageWarn, setStorageWarn] = useState(false);
  const p = state.projects.find((x) => x.id === state.active);
  function update(changes) {
    setState((old) => ({ ...old, ...changes }));
  }
  function change(patch) {
    setState((old) => ({
      ...old,
      projects: old.projects.map((x) => {
        if (x.id !== old.active) return x;
        const next = { ...x, ...patch };
        const tracked = ['row', 'done', 'notes', 'hook', 'yarn', 'size', 'progressPhoto'].some(
          (k) => k in patch
        );
        return tracked ? { ...next, journal: pushSnapshot(x.journal, next) } : next;
      }),
    }));
  }
  async function addPhoto(file) {
    if (!p || !file) return;
    try {
      const photo = await picture(file);
      change({ progressPhoto: 'data:' + photo.mimeType + ';base64,' + photo.data });
    } catch {
      setStorageWarn(true);
    }
  }
  function restore(snap) {
    if (!p) return;
    const next = restoreSnapshot(p, snap);
    setState((old) => ({
      ...old,
      projects: old.projects.map((x) =>
        x.id === old.active ? { ...next, journal: pushSnapshot(x.journal, next) } : x
      ),
    }));
  }
  const hands = useHands(state, update, action);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      setStorageWarn(false);
    } catch {
      setStorageWarn(true);
    }
  }, [state, storageKey]);
  useEffect(() => {
    const hide = () => setMenu(false);
    window.addEventListener('click', hide);
    return () => window.removeEventListener('click', hide);
  }, []);
  // Assist and Review ask for the shared sign-in dialog without prop drilling.
  useEffect(() => {
    const ask = (e) => { if (!account.signedIn) modal(e.detail === 'entrim' ? 'settings' : 'account'); };
    window.addEventListener('hookyarn:signin', ask);
    return () => window.removeEventListener('hookyarn:signin', ask);
  }, [account.signedIn]);
  function close() {
    if (dialog === 'hands' && (hands.session.calibration || hands.session.request))
      hands.stop();
    if (setup) {
      const url = new URL(location.href);
      url.searchParams.delete('setup');
      history.replaceState(null, '', url);
    }
    modal('');
  }
  function go(to) {
    if (to === 'Stitch rescue') {
      modal('rescue');
      return;
    }
    setSearch('');
    setPage(to);
    close();
    window.scrollTo(0, 0);
  }
  function action(kind, value) {
    if (!p) return;
    if (kind === 'stop') return hands.stop();
    let { row, stitch, rows } = p;
    const here = rows[row - 1];
    if (kind === 'left')
      return hands.say(
        here.count
          ? here.count - stitch + tr(' stitches left.')
          : tr('No target. ') + stitch + tr(' stitches counted.')
      );
    if (kind === 'read') return hands.say(tr(p.video ? 'Step ' : 'Row ') + row + '. ' + tr(here.instruction));
    let done = false;
    if (kind === 'next' || kind === 'row') {
      if (kind === 'next' && row === rows.length) done = true;
      else {
        row = kind === 'next' ? row + 1 : value;
        if (row < 1 || row > rows.length)
          return hands.say(tr(p.video ? 'Choose a step from one to ' : 'Choose a row from one to ') + rows.length);
        stitch = 0;
      }
    } else {
      const plus = kind === 'auto' || kind === 'plus';
      if (plus) hands.beat();
      [row, stitch, done] = run(
        'advance',
        row,
        stitch,
        rows.map((r) => r.count),
        plus ? 1 : -1,
        kind === 'auto'
      );
    }
    change({ row, stitch, done });
    if (done) {
      hands.stop();
      go('Guide');
    } else if (row !== p.row && hands.active && state.narrate)
      hands.say(tr(p.video ? 'Step ' : 'Row ') + row + '. ' + tr(rows[row - 1].instruction));
  }
  function add(pattern, save = false, start = true) {
    if (!start) {
      update({
        saved: [{ ...pattern, id: 'p' + crypto.randomUUID(), custom: true }, ...state.saved],
      });
      go('Patterns');
      return;
    }
    hands.stop();
    const id = crypto.randomUUID();
    const next = { ...pattern, id, stitch: 0, row: 1, done: false };
    update({
      active: id,
      projects: [next, ...state.projects],
      saved: save ? [{ ...pattern, id: 'p' + id }, ...state.saved] : state.saved,
    });
    go('Guide');
  }
  function openProject(x) {
    if (p?.id !== x.id) hands.stop();
    update({ active: x.id });
    go('Guide');
  }
  function preview(x) {
    pick(x);
    modal('pattern');
  }
  function confirmRemove() {
    if (
      item?.sourceId &&
      ![...state.projects, ...state.saved].some(
        (x) => x.id !== item.id && x.sourceId === item.sourceId
      )
    ) {
      original(item.sourceId, 'delete').catch(() => {});
    }
    if (dialog === 'forget') update({ saved: state.saved.filter((x) => x.id !== item.id) });
    else {
      const projects = state.projects.filter((x) => x.id !== item.id);
      if (state.active === item.id) {
        hands.stop();
        update({ projects, active: projects[0]?.id });
      } else update({ projects });
    }
    close();
  }
  const library = [...state.saved, ...patterns.slice(1), patterns[0]];
  const list = (page === 'Patterns' ? library : state.projects).filter((x) =>
    tr(x.name).toLowerCase().includes(search.trim().toLowerCase())
  );
  const projects = page === 'My projects';
  const newButton = (
    <button className="primary" onClick={() => modal('new')}>
      <Plus />
      {tr('New project')}
    </button>
  );
  const quick = tools.map(([id, name, desc]) => (
    <button className={'tool ' + id} key={id} onClick={() => modal(id)}>
      <div className="drawing">
        <Art kind={id} />
      </div>
      <div>
        <h3>{tr(name)}</h3>
        <p>{tr(desc)}</p>
      </div>
      <ArrowUpRight />
    </button>
  ));
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => go('Workspace')}>
            <Logo />
            {tr('HookSync')}
          </button>
          <nav>
            {nav.map(([name, I]) => (
              <button
                key={name}
                onClick={() => go(name)}
                className={
                  page === name || (name === 'My projects' && page === 'Guide') ? 'current' : ''
                }
              >
                <I />
                {tr(name)}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <select
              className="locale"
              value={lang()}
              aria-label={tr('Language')}
              onChange={(e) => switchLanguage(e.target.value)}
            >
              {Object.entries(languages).map(([k, v]) => (
                <option key={k} value={k}>
                  {tr(v)}
                </option>
              ))}
            </select>
            {hands.active && (
              <button
                className="live"
                aria-label={tr('Listening settings')}
                onClick={() => modal('hands')}
              >
                <AudioLines />
              </button>
            )}
            <button className="icon" aria-label={tr('Help')} onClick={() => modal('help')}>
              <CircleHelp />
            </button>
            <button
              className="icon"
              aria-label={tr('Settings')}
              onClick={() => modal('settings')}
            >
              <Settings />
            </button>
            {!account.signedIn ? (
              <button className="signin-button" onClick={() => modal('account')}>{tr('Sign in')}</button>
            ) : <button
              className="avatar"
              aria-label={tr('Profile')}
              onClick={() => modal('settings')}
            >
              {(state.name === 'Maker' && account.name || state.name).trim().slice(0, 1).toUpperCase() || 'M'}
            </button>}
          </div>
        </div>
      </header>
      <main className="wrap">
        {storageWarn && (
          <p className="warning">
            {tr('Browser storage is full or unavailable. Changes may be lost after reload.')}
          </p>
        )}
        {page === 'Guide' && p ? (
          <Guide {...{ p, action, modal, go, hands, addPhoto }} />
        ) : (
          <>
            <div className="heading">
              <h1>
                {page === 'Workspace' ? (
                  <>
                    {tr('My workspace')}
                    <Rays />
                  </>
                ) : page === 'Community' ? (
                  tr('Community')
                ) : (
                  tr(page)
                )}
              </h1>
              {tr(newButton)}
            </div>
            {page === 'Workspace' ? (
              <>
                {p ? (
                  <div className="grid">
                    <section className={'hero ' + p.kind}>
                      <div className="hero-art">
                        <Art kind={p.kind} />
                      </div>
                      <div className="hero-text">
                        <span className="status">
                          <i />
                          {tr(p.done ? 'Completed' : 'Current project')}
                        </span>
                        <h2>{tr(p.name)}</h2>
                        <p className="materials">
                          {tr(
                            [p.hook && p.hook + (!/hook/i.test(p.hook) ? ' hook' : ''), p.yarn]
                              .filter(Boolean)
                              .join('  ·  ') || p.rows.length + (p.video ? ' steps' : ' rows')
                          )}
                        </p>
                        <div className="progress">
                          <div className="between">
                            <span>
                              {tr(p.video ? 'Step ' : 'Row ')}
                              <b>{tr(p.row)}</b>
                              {tr(' of ')}
                              {tr(p.rows.length)}
                            </span>
                            <b>{tr(progress(p))}%</b>
                          </div>
                          <div className="track">
                            <div style={{ width: progress(p) + '%' }} />
                          </div>
                        </div>
                        <button className="primary" onClick={() => go('Guide')}>
                          {tr(p.done ? 'View project' : 'Continue project')}
                          <ArrowRight />
                        </button>
                      </div>
                      <button
                        className="more icon"
                        aria-label={tr('Project options')}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenu(!menu);
                        }}
                      >
                        <Ellipsis />
                      </button>
                      {menu && (
                        <div className="menu card">
                          <button onClick={() => modal('edit')}>
                            <Pencil />
                            {tr('Edit project')}
                          </button>
                          <button onClick={() => go('My projects')}>
                            <FolderOpen />
                            {tr('All projects')}
                          </button>
                          <button
                            onClick={() => {
                              pick(p);
                              modal('remove');
                            }}
                          >
                            <Trash2 />
                            {tr('Delete project')}
                          </button>
                        </div>
                      )}
                    </section>
                    {p.done ? (
                      <div className="card empty">
                        <Check />
                        <h3>{tr('Project complete!')}</h3>
                        <button className="outline" onClick={() => go('My projects')}>
                          {tr('My projects')}
                        </button>
                      </div>
                    ) : (
                      <Counter {...{ p, action, modal, hands }} />
                    )}
                  </div>
                ) : (
                  <div className="empty card">
                    <h2>{tr('Start a crochet project')}</h2>
                    <button className="outline" onClick={() => go('Patterns')}>
                      {tr('Browse patterns')}
                    </button>
                  </div>
                )}
                <section className="block">
                  <h2>{tr('Quick tools')}</h2>
                  <div className="tools">{quick}</div>
                </section>
                <section className="block">
                  <div className="between">
                    <h2>{tr(state.saved.length ? 'My patterns' : 'Pattern picks')}</h2>
                    <button className="link" onClick={() => go('Patterns')}>
                      {tr('View all ')}
                      <ArrowRight />
                    </button>
                  </div>
                  <Shelf items={library.slice(0, 3)} open={preview} />
                </section>
              </>
            ) : page === 'Community' ? (
              <Social state={state} update={update} p={p} />
            ) : (
              <>
                {!projects && <div className="tools">{quick.slice(1)}</div>}
                <label className="search">
                  <Search />
                  <input
                    placeholder={tr(projects ? 'Search projects' : 'Search patterns')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <Shelf
                  items={list}
                  open={projects ? openProject : preview}
                  projects={projects}
                  remove={(x) => {
                    pick(x);
                    modal(projects ? 'remove' : 'forget');
                  }}
                />
                {!list.length && (
                  <div className="empty">
                    {tr(
                      search
                        ? 'No matches. Try another name.'
                        : 'No projects yet. Choose New project to start.'
                    )}
                  </div>
                )}
                <small className="local">
                  {tr('Your projects and progress are saved in this browser.')}
                </small>
              </>
            )}
          </>
        )}
      </main>
      {dialog && (
        <Modal key={dialog} title={tr(dialog === 'row' && p?.video ? 'Edit step' : titles[dialog])} close={close}>
          {dialog === 'account' && <AccountPanel account={account} onGuest={close} view="account" />}
          {['rescue', 'generate', 'import'].includes(dialog) && (account.signedIn
            ? <Assist mode={dialog} project={p} add={add} close={close} />
            : <AccountPanel account={account} view={dialog} onGuest={close} />
          )}
          {dialog === 'yarn' && <YarnCalculator project={p} />}
          {dialog === 'journal' && p && <Journal project={p} restore={restore} />}
          {dialog === 'explain' && p && (
            <ExplainRow
              row={(p.rows[p.row - 1] || {}).instruction || ''}
              index={p.row}
              close={close}
            />
          )}
          {dialog === 'new' && (
            <div className="flow options">
              {[
                [Pencil, 'Blank project', 'manual'],
                [BookOpen, 'Browse patterns', 'Patterns'],
                [ArrowUpRight, 'Import pattern', 'import'],
                [AudioLines, 'Generate pattern', 'generate'],
              ].map(([I, n, k]) => (
                <button
                  key={n}
                  className="outline"
                  onClick={() => (k === 'Patterns' ? go(k) : modal(k))}
                >
                  <I />
                  {tr(n)}
                  <ChevronRight />
                </button>
              ))}
            </div>
          )}
          {['manual', 'edit', 'row'].includes(dialog) && (
            <Editor
              mode={dialog}
              p={p}
              save={(data) => {
                if (dialog === 'manual') return add(data);
                if (dialog === 'edit') change(data);
                else
                  change({
                    rows: p.rows.map((r, i) => (i === p.row - 1 ? data : r)),
                    stitch: data.count ? Math.min(data.count, p.stitch) : p.stitch,
                  });
                close();
              }}
            />
          )}
          {dialog === 'hands' && <Hands {...{ state, hands, update, close, project: p }} />}
          {dialog === 'settings' && (
            <div className="flow">
              <AccountPanel account={account} copyGuest={canCopy ? copyGuest : null} />
              {account.signedIn && <Entrim />}
              <label>
                {tr('Display name')}
                <input
                  value={state.name}
                  maxLength={35}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label>
                {tr('Base reading speed · ')}
                {tr(Number(state.speed).toFixed(1))}×
                <input
                  type="range"
                  value={state.speed}
                  min=".7"
                  max="1.4"
                  step=".1"
                  onChange={(e) => update({ speed: +e.target.value })}
                />
              </label>
              <small>
                {tr(
                  'Reading speed follows your stitch pace. Projects and reading preferences stay in this browser.'
                )}
              </small>
              {p && !p.done && (
                <button className="outline" onClick={() => modal('hands')}>
                  <Mic />
                  {tr('Hands-free settings')}
                </button>
              )}
              {state.profile && (
                <button
                  className="link"
                  onClick={() => {
                    hands.stop();
                    update({ profile: null });
                  }}
                >
                  {tr('Clear sound calibration')}
                </button>
              )}
              <button className="primary" onClick={close}>
                {tr('Done')}
              </button>
            </div>
          )}
          {dialog === 'help' && (
            <div className="flow">
              <h3>{tr('Pick up your hook')}</h3>
              <p>
                {tr(
                  'Daisy Tote Bag is a sample project opened halfway through a row. Try the counter or start fresh with New project. Use the row arrows to move between rows. Changing rows starts a new count.'
                )}
              </p>
              <h3>{tr('Keep your place')}</h3>
              <p>
                {tr(
                  'Continue project opens your row guide. Edit instructions and targets, listen to a step, or train the counter in Hands-free mode. For quiet hooks, manual counts are more reliable.'
                )}
              </p>
              <h3>{tr('Check an edge')}</h3>
              <p>
                {tr(
                  'Open Stitch rescue, photograph the last few rows and mention your expected count. Verify AI suggestions before undoing a stitch.'
                )}
              </p>
              <button className="primary" onClick={close}>
                {tr('Got it')}
              </button>
            </div>
          )}
          {dialog === 'pattern' && <Review initial={item} library commit={add} />}
          {['forget', 'remove', 'reset'].includes(dialog) && (
            <div className="flow">
              <p>
                {tr(
                  dialog === 'reset'
                    ? 'Set the stitch count for row ' + p.row + ' back to zero?'
                    : 'Remove “' + item.name + '” from this browser? This cannot be undone.'
                )}
              </p>
              <div className="actions">
                <button className="outline" onClick={close}>
                  {tr('Cancel')}
                </button>
                <button
                  className="primary"
                  onClick={() =>
                    dialog === 'reset' ? (change({ stitch: 0 }), close()) : confirmRemove()
                  }
                >
                  {tr(dialog === 'reset' ? 'Reset count' : 'Delete')}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
