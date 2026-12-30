import { SignInLink } from './Entrim';
import { t as tr } from './i18n';
import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  FileUp,
  LoaderCircle,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Check,
  ImagePlus,
  X,
  Play,
  Type,
} from 'lucide-react';
import { readPdf, picture } from './source';
import { makeGuide, request } from './importer';
import { Review, SizeOptions } from './Review';
import { sizeInfo, captionText, sizeKey, captionSteps, videoId } from './pattern';
import { t } from './i18n';

function FilePicker({ rescue, file, preview, choose }) {
  const picker = useRef(null),
    camera = useRef(null);
  function select(e) {
    if (e.target.files?.length) choose(e.target.files[0]);
    e.target.value = '';
  }
  return (
    <>
      <input
        hidden
        ref={picker}
        type="file"
        accept={rescue ? 'image/*' : 'image/*,application/pdf,.pdf,.txt,.vtt,.srt'}
        onChange={select}
      />
      <input
        hidden
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={select}
      />
      {file ? (
        <div className="file">
          {preview ? <img src={preview} alt={tr('Selected crochet work')} /> : <FileUp />}
          <div>{tr(file.name)}</div>
          <button
            className="icon"
            type="button"
            aria-label={tr('Remove file')}
            onClick={() => choose(null)}
          >
            <X />
          </button>
        </div>
      ) : (
        <button
          className="drop"
          type="button"
          onClick={() => picker.current.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files[0]) choose(e.dataTransfer.files[0]);
          }}
        >
          <ImagePlus size={30} />
          <b>{tr(rescue ? 'Upload a photo' : 'Choose a file')}</b>
          <small>
            {tr(
              rescue
                ? 'Include the live loop and both edges'
                : 'Photo, PDF, text or captions · up to 20 MB'
            )}
          </small>
        </button>
      )}
      <button type="button" className="outline full" onClick={() => camera.current.click()}>
        <Camera />
        {tr('Take a photo')}
      </button>
    </>
  );
}

export function Assist({ mode, project, add, close }) {
  const rescue = mode === 'rescue',
    generate = mode === 'generate';
  const [tab, setTab] = useState('File');
  const [file, setFile] = useState(null),
    [preview, setPreview] = useState('');
  const [url, setUrl] = useState(''),
    [source, setSource] = useState(''),
    [notes, setNotes] = useState('');
  const [useContext, setContext] = useState(!!project && !project.demo);
  const [busy, setBusy] = useState(''),
    [issue, warn] = useState(''),
    [result, show] = useState(null);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );
  const [input, prepare] = useState(null),
    [table, setTable] = useState(0),
    [size, setSize] = useState('');
  const [language, setLanguage] = useState('');
  const fetchedTrack = useRef(false);
  const subtitleOptions = useRef(null);
  const prepared = tab === 'File' ? input : { source };
  async function choose(f) {
    prepare(null);
    setSize('');
    setTable(0);

    setPreview('');
    setFile(null);
    warn('');
    if (!f) return;
    if (f.size > 20000000) return warn('Please use a file under 20 MB.');
    if (f.type.startsWith('image/')) setPreview(URL.createObjectURL(f));
    else if (rescue || !/\.(pdf|txt|srt|vtt)$/i.test(f.name))
      return warn('Choose a supported file type.');
    setFile(f);
    if (rescue) return;
    try {
      setBusy('Preparing your file');
      let data;
      if (f.type.startsWith('image/')) {
        const photo = await picture(f);
        data = {
          source: '[Reference image1]',
          images: [photo],
          media: [
            {
              id: 'image1',
              hint: f.name,
              url: 'data:' + photo.mimeType + ';base64,' + photo.data,
            },
          ],
        };
      } else if (/\.pdf$/i.test(f.name)) data = await readPdf(f, setBusy);
      else
        data = {
          source: /\.(srt|vtt)$/i.test(f.name) ? captionText(await f.text()) : await f.text(),
        };
      prepare(data);
      const { sizes } = sizeInfo(data);
      const sample = data.source.match(/pattern is in size (\w+)/i)?.[1];
      setSize(sizes.find((x) => x === sizeKey(sample)) || sizes[0] || '');
    } catch {
      warn(t('Could not read the file. Check the PDF or use a shorter section.'));
      setFile(null);
    } finally {
      setBusy('');
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    warn('');
    let data = { source: source.trim(), mode, notes: notes.trim() };
    if (!generate && tab === 'File' && !file)
      return warn(
        rescue
          ? 'Add a clear photo of your stitches.'
          : 'Choose a photo, PDF or text file first.'
      );
    if (!rescue && tab === 'YouTube') {
      data.video = videoId(url);
      if (!data.video) return warn('Enter a valid YouTube video link.');
    } else if ((generate || tab === 'Text') && !data.source)
      return warn(
        generate ? 'Describe what you want to make.' : 'Paste some pattern instructions.'
      );
    try {
      if (rescue) {
        data.images = [await picture(file)];
        if (project && useContext) {
          const here = project.rows[project.row - 1];
          const previous = project.row > 1 ? project.rows[project.row - 2] : null;
          data.source =
            'Project: ' +
            project.name +
            '. Row ' +
            project.row +
            ' of ' +
            project.rows.length +
            ': ' +
            here.instruction +
            '. Target: ' +
            here.count +
            ', counted: ' +
            project.stitch +
            (previous
              ? '. Previous row ' + (project.row - 1) + ': ' + previous.instruction + '. Target: ' + previous.count
              : '') +
            (here.count && project.stitch
              ? '. Difference: ' + (project.stitch - here.count)
              : '');
        }
        setBusy('Checking the stitches');
        const { result: r } = await request('assist', data);
        if (!r?.finding || !r?.steps?.length) throw Error(t('Check failed. Try again.'));
        show(r);
        return;
      }
      if (!generate && tab === 'File') data = { ...input, mode, notes: notes.trim() };
      if (data.video) {
        if (!data.source) {
          setBusy('Loading subtitles');
          const reply = await request('captions', { video: data.video, language });
          data.source = reply.transcript || '';
          fetchedTrack.current = { language: reply.language || '' };
          setSource(data.source);
        }
        data.trackLanguage = fetchedTrack.current?.language || '';
        data.source = captionText(data.source);
        if (data.source.length > 45000)
          throw Error(t('These subtitles are too long. Paste a section of up to 45,000 characters.'));
        if (!data.source) throw Error(t('No subtitle cues found.'));
      }
      setBusy('Preparing your guide');
      let draft;
      try {
        draft = await makeGuide(data, size, table);
      } catch (error) {
        if (!data.video || !error.unavailable) throw error;
        const rows = captionSteps(data.source);
        if (!rows.length) throw error;
        draft = {
          name: t('Caption guide') + ' · ' + data.video,
          kind: 'import',
          custom: true,
          rows,
          video: data.video,
          captionOnly: true,
          issues: [],
          checked: false,
          sizes: [],
          notes:
            'AI conversion is unavailable. These steps group the original subtitles by time. Check the video before setting stitch counts.',
        };
      }
      prepare(data);
      show(draft);
    } catch (err) {
      if (tab === 'YouTube' && subtitleOptions.current) subtitleOptions.current.open = true;
      warn(err.message || 'Unable to read that file. Try an image or paste the text.');
    } finally {
      setBusy('');
    }
  }

  if (result && rescue)
    return (
      <div className="flow">
        {preview && <img className="result-image" src={preview} alt={tr('Uploaded area')} />}
        <h3>{tr(result.finding)}</h3>
        <p>{tr(result.evidence)}</p>
        <section className="note">
          <b>{tr('Check before undoing')}</b>
          <p>{tr(result.check)}</p>
        </section>
        <h4>{tr('How far to unravel')}</h4>
        <p>{tr(result.undo)}</p>
        <h4>{tr('Repair steps')}</h4>
        {result.steps.map((s, i) => (
          <label className="tick" key={i}>
            <input type="checkbox" />
            <span>{tr(s)}</span>
          </label>
        ))}
        <section className="note gold">
          <b>
            <Sparkles />
            {tr('Make it intentional')}
          </b>
          <p>{tr(result.creative)}</p>
        </section>
        <div className="actions">
          <button className="outline" onClick={() => show(null)}>
            <RotateCcw />
            {tr('Check again')}
          </button>
          <button className="primary" onClick={close}>
            <Check />
            {tr('Done')}
          </button>
        </div>
      </div>
    );

  if (result)
    return <Review initial={result} input={input} back={() => show(null)} commit={add} />;
  return (
    <form className="flow" onSubmit={submit}>
      <fieldset disabled={!!busy} className="flow">
        {rescue ? (
          <p>
            {tr(
              'Show the area that looks off. Get a likely cause, the smallest repair and a creative way to keep it.'
            )}
          </p>
        ) : (
          !generate && (
            <div className="tabs">
              {[
                ['File', Upload],
                ['YouTube', Play],
                ['Text', Type],
              ].map(([t, I]) => (
                <button
                  type="button"
                  key={t}
                  className={tab === t ? 'chosen' : ''}
                  onClick={() => {
                    setTab(t);
                    fetchedTrack.current = false;
                    setFile(null);
                    prepare(null);
                    setSize('');
                    setTable(0);
                    setPreview('');
                    warn('');
                    setSource('');
                  }}
                >
                  <I />
                  {tr(t)}
                </button>
              ))}
            </div>
          )
        )}
        {!generate && tab === 'File' && <FilePicker {...{ rescue, file, preview, choose }} />}
        {tab === 'YouTube' && (
          <>
            <label>
              {tr('YouTube link')}
              <input
                type="text"
                inputMode="url"
                autoComplete="off"
                value={url}
                onChange={(e) => {
                  const next = e.target.value;
                  if (videoId(url) && videoId(url) !== videoId(next)) {
                    setTable(0);
                    setSize('');
                    setSource('');
                    fetchedTrack.current = false;
                  }
                  setUrl(next);
                  warn('');
                }}
                placeholder="https://youtu.be/…"
              />
            </label>
            <small>
              {tr(
                'Paste a public tutorial link. HookSync will look for captions with timestamps.'
              )}
            </small>
            <details className="resize" ref={subtitleOptions}>
              <summary>{tr('Subtitle language and manual import')}</summary>
              <div className="flow">
                <label>
                  {tr('Subtitle language')}
                  <select
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value);
                      if (fetchedTrack.current) {
                        setTable(0);
                        setSize('');
                        setSource('');
                        fetchedTrack.current = false;
                      }
                      warn('');
                    }}
                  >
                    <option value="">{tr('Automatic')}</option>
                    <option value="en">{tr('English')}</option>
                    <option value="uk">Українська</option>
                    <option value="ru">Русский</option>
                  </select>
                </label>
                <label>
                  {tr('Upload subtitles (.srt, .vtt)')}
                  <input
                    type="file"
                    accept=".srt,.vtt"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 1000000)
                        return warn(t('Select a shorter section or fewer scans.'));
                      warn('');
                      fetchedTrack.current = false;
                      setSize('');
                      setTable(0);
                      try {
                        const transcript = captionText(await f.text());
                        setSource(transcript);
                        if (!transcript) warn(t('No subtitle cues found.'));
                        else if (transcript.length > 45000)
                          warn(t('These subtitles are too long. Paste a section of up to 45,000 characters.'));
                      } catch {
                        warn(t('Could not read the file. Check the PDF or use a shorter section.'));
                      }
                    }}
                  />
                </label>
                <label>
                  {tr('Transcript (optional)')}
                  <textarea
                    rows={5}
                    value={source}
                    onChange={(e) => {
                      setSource(e.target.value);
                      fetchedTrack.current = false;
                      setTable(0);
                      setSize('');
                      warn('');
                    }}
                    maxLength={45001}
                    placeholder={tr('Paste the row instructions here…')}
                  />
                </label>
                {videoId(url) && (
                  <a
                    className="link"
                    target="_blank"
                    rel="noreferrer"
                    href={'https://www.youtube.com/watch?v=' + videoId(url)}
                  >
                    <Play />
                    {tr('Open YouTube tutorial')}
                  </a>
                )}
              </div>
            </details>
          </>
        )}

        {(generate || tab === 'Text') && (
          <label>
            {tr(generate ? 'What would you like to crochet?' : 'Pattern text')}
            <textarea
              rows={5}
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                fetchedTrack.current = false;
                setTable(0);
                setSize('');
              }}
              maxLength={45001}
              placeholder={tr(
                generate
                  ? 'A small ribbed pouch for sunglasses, using a 4 mm hook and cotton yarn…'
                  : 'Paste the row instructions here…'
              )}
            />
          </label>
        )}
        {!generate && !rescue && prepared && (
          <SizeOptions source={prepared} {...{ size, table, setSize, setTable }} />
        )}
        {!generate && (
          <label>
            {tr(rescue ? 'What seems wrong? (optional)' : 'Preferences (optional)')}
            <input
              maxLength={900}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tr(
                rescue
                  ? 'The right edge is getting narrower…'
                  : 'For example, keep the original terminology'
              )}
            />
          </label>
        )}
        {rescue && project && (
          <label className="tick">
            <input
              type="checkbox"
              checked={useContext}
              onChange={(e) => setContext(e.target.checked)}
            />
            {tr('Include ')}
            {tr(project.name)}
            {tr(', row ')}
            {tr(project.row)}
          </label>
        )}
        <small>
          {tr('HookSync sends submitted material to Entrim for analysis.')}{' '}
          {tr(
            rescue
              ? 'Confirm the count before pulling any yarn.'
              : tab === 'YouTube'
                ? 'If YouTube does not return captions, HookSync sends the video ID and language to Subtext.'
                : 'Finished-piece photos produce estimates.'
          )}
        </small>
        {issue && (
          <div className="warning" role="alert">
            {tr(issue)}
            {issue === t('Sign in to use HookSync.') && <SignInLink />}
          </div>
        )}
        <button className="primary full">
          {busy ? (
            <>
              <LoaderCircle className="spin" />
              {tr(busy)}…
            </>
          ) : (
            <>
              <Sparkles />
              {tr(rescue ? 'Analyze photo' : generate ? 'Generate pattern' : 'Create guide')}
            </>
          )}
        </button>
      </fieldset>
    </form>
  );
}
