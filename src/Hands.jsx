import { t as tr, voiceLang } from './i18n';
import { useState, useRef, useEffect } from 'react';
import { Mic, AudioLines, Square, Volume2 } from 'lucide-react';
import { run, voiceAction } from './core';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Compute normalized frequency-band energies in the browser. Keep raw audio transient.
function features(analyser, rate, data) {
  analyser.getFloatFrequencyData(data);
  const edges = [180, 450, 850, 1400, 2200, 3200, 4600, 6500, 9000, 13000];
  const bins = [];
  let total = 0;
  for (let j = 1; j < edges.length; j++) {
    const start = Math.ceil((edges[j - 1] * analyser.fftSize) / rate);
    const end = Math.min(data.length, Math.ceil((edges[j] * analyser.fftSize) / rate));
    let power = 0;
    for (let i = start; i < end; i++) power += 10 ** (data[i] / 10);
    bins.push(power);
    total += power;
  }
  return [10 * Math.log10(total + 1e-14), ...bins.map((b) => Math.sqrt(b / (total + 1e-14)))];
}

export function useHands(state, update, onAction) {
  const [session, setSession] = useState({}),
    live = useRef({}),
    latest = useRef({});
  const times = useRef([]),
    last = useRef(0),
    speaker = useRef(false);
  latest.current = { state, update, onAction };
  const view = (patch) => setSession((old) => ({ ...old, ...patch }));
  function stop(issue = '') {
    const old = live.current;
    live.current = {};
    clearInterval(old.interval);
    clearTimeout(old.retry);
    old.stream?.getTracks().forEach((t) => t.stop());
    old.context?.close().catch(() => {});
    if (old.recognition) {
      old.recognition.onend = null;
      old.recognition.onerror = null;
      old.recognition.abort();
    }
    if (speaker.current) window.speechSynthesis?.cancel();
    speaker.current = false;
    setSession({ issue });
  }
  useEffect(() => () => stop(), []);
  function beat() {
    const now = performance.now();
    if (last.current)
      times.current = [...times.current.slice(-10), (now - last.current) / 1000];
    last.current = now;
  }
  function say(text) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      view({ issue: 'Read-aloud is unavailable in this browser.' });
      return;
    }
    window.speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.lang = voiceLang();
    line.rate = run('pace', times.current, latest.current.state.speed);
    speaker.current = line;
    line.onend = line.onerror = (e) => {
      if (speaker.current === line) {
        speaker.current = false;
        if (e.type === 'error')
          view({
            issue: 'Voice playback is unavailable. Check your device voice settings.',
          });
      }
    };
    window.speechSynthesis.speak(line);
  }
  function listenToCommands(task) {
    if (!Recognition) {
      view({
        voice: false,
        issue: 'This browser does not support speech commands. Try Chrome or Edge.',
      });
      return;
    }
    const recognition = (task.recognition = new Recognition());
    recognition.continuous = true;
    recognition.lang = voiceLang();
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      if (live.current !== task || speaker.current) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!e.results[i].isFinal) continue;
        const words = e.results[i][0].transcript;
        const { wake, commands } = latest.current.state;
        const command = voiceAction(words, wake, commands);
        view({ heard: words, issue: '' });
        if (command) latest.current.onAction(...command);
      }
    };
    recognition.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      recognition.onend = null;
      const message =
        'Voice input stopped (' + e.error + '). Check browser permissions and your connection.';
      if (task.stream) view({ voice: false, issue: message });
      else stop(message);
    };
    function start() {
      if (live.current !== task) return;
      try {
        recognition.start();
        view({ voice: true });
      } catch {
        view({ issue: 'Voice recognition could not start.', voice: false });
      }
    }
    recognition.onend = () => {
      if (live.current === task) task.retry = setTimeout(start, 350);
    };
    start();
  }
  async function start(mode, voice) {
    stop();
    const task = live.current;
    if (mode === 'voice') {
      listenToCommands(task);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia)
      return stop('A secure browser with microphone access is required.');
    const calibration = mode === 'calibrate';
    view({ request: true, issue: '' });
    try {
      task.context = new (window.AudioContext || window.webkitAudioContext)();
      await task.context.resume();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: false,
          autoGainControl: false,
          echoCancellation: false,
        },
      });
      if (live.current !== task) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      task.stream = stream;
      const ctx = task.context,
        analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(analyser);
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.18;
      const bins = new Float32Array(analyser.frequencyBinCount);
      const quiet = [],
        slots = Array.from({ length: 5 }, () => []);
      const began = performance.now();
      let lock = 0,
        prior = null,
        before = -150,
        nextPaint = 0;
      view({ request: false, calibration, sound: !calibration, slot: -1 });
      if (voice && !calibration) listenToCommands(task);
      stream.getAudioTracks()[0].onended = () => {
        if (live.current === task) stop('Microphone disconnected.');
      };
      task.interval = setInterval(() => {
        if (live.current !== task) return;
        const now = performance.now(),
          elapsed = now - began;
        const sample = features(analyser, ctx.sampleRate, bins);
        const slot = Math.floor((elapsed - 2500) / 2200);
        if (now > nextPaint) {
          view({
            meter: Math.max(2, Math.min(100, (sample[0] + 91) * 1.55)),
            slot,
          });
          nextPaint = now + 100;
        }
        if (calibration) {
          if (slot < 0) {
            if (elapsed > 370) quiet.push(sample);
          } else if (slot < 5) slots[slot].push(sample);
          else {
            const model = run('train', quiet, slots);
            stop();
            if (!model.length)
              return view({
                issue:
                  'The hook was too quiet against the background. Move closer, reduce noise and try again.',
              });
            latest.current.update({ profile: model });
            view({ trained: true });
          }
          return;
        }
        const { profile, sensitivity } = latest.current.state;
        if (speaker.current) {
          lock = now + 420;
          prior = null;
          return;
        }
        if (
          prior &&
          now > lock &&
          prior[0] > before &&
          prior[0] >= sample[0] &&
          prior[0] >= profile[0] - sensitivity * 4 &&
          run('matches', profile, prior, sensitivity)
        ) {
          lock = now + 660;
          latest.current.onAction('auto');
        }
        before = prior?.[0] ?? -150;
        prior = sample;
      }, 35);
    } catch {
      if (live.current === task)
        stop('Cannot access the microphone. Allow access in your browser, then try again.');
    }
  }
  return {
    session,
    active: !!(session.voice || session.sound),
    say,
    beat,
    stop,
    start,
  };
}

export function Hands({ hands, state, update, project, close }) {
  const { session: s, active, start, stop } = hands;
  const [voice, setVoice] = useState(!!Recognition);
  return (
    <div className="flow">
      {active && (
        <section className="note">
          <b>
            {tr('Listening · ')}
            {tr(s.sound ? 'Hook sounds' : '')} {tr(s.voice ? 'Voice commands' : '')}
          </b>
          <p>
            {tr('Row ')}
            {tr(project.row)} · {tr(project.stitch)}
            {tr(' stitches')}
          </p>
          {s.heard && (
            <small>
              {tr('Heard “')}
              {tr(s.heard)}”
            </small>
          )}
        </section>
      )}
      {s.issue && (
        <div role="alert" className="warning">
          {tr(s.issue)}
        </div>
      )}
      {s.calibration && (
        <div className="note">
          <h3>
            {tr(
              s.slot < 0
                ? 'Stay quiet for a moment'
                : 'Make one stitch · ' + Math.min(5, s.slot + 1) + ' of 5'
            )}
          </h3>
          <p>{tr('Make just one stitch each time the number changes.')}</p>
        </div>
      )}
      {(s.calibration || s.sound) && (
        <div className="track">
          <div style={{ width: s.meter + '%' }} />
        </div>
      )}
      {active || s.calibration || s.request ? (
        <div className="actions">
          <button className="outline" onClick={() => stop()}>
            <Square />
            {tr(active ? 'Stop listening' : 'Cancel')}
          </button>
          {active && (
            <button className="primary" onClick={close}>
              {tr('Keep working')}
            </button>
          )}
        </div>
      ) : (
        <>
          <p>
            {tr(
              'Place the microphone close to your hook. Start with a quiet pause, then make five practice stitches as prompted.'
            )}
          </p>
          {state.profile && (
            <>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={voice}
                  disabled={!Recognition}
                  onChange={(e) => setVoice(e.target.checked)}
                />
                {tr('Include voice commands')}
              </label>
              <button className="primary full" onClick={() => start('listen', voice)}>
                <AudioLines />
                {tr('Start counting')}
              </button>
            </>
          )}
          <button
            className={state.profile ? 'outline' : 'primary'}
            onClick={() => start('calibrate')}
          >
            <AudioLines />
            {tr(state.profile ? 'Recalibrate hook' : 'Calibrate hook')}
          </button>
          <button className="outline" onClick={() => start('voice')}>
            <Mic />
            {tr('Voice commands only')}
          </button>
          {!Recognition && (
            <small>
              {tr(
                'Speech recognition isn’t available here. Try Chrome or Edge for voice commands.'
              )}
            </small>
          )}
        </>
      )}
      <small>
        {tr(
          'Experimental sound counting advances at each row target. Check totals and use − or + to correct them. Hook analysis stays on this device. Your browser may send speech to its recognition service.'
        )}
      </small>
      {state.profile && (
        <label>
          {tr('Sensitivity · ')}
          {tr(['Lower', 'Normal', 'Higher'][state.sensitivity + 1])}
          <input
            type="range"
            min="-1"
            max="1"
            step="1"
            value={state.sensitivity}
            onChange={(e) => update({ sensitivity: +e.target.value })}
          />
        </label>
      )}
      <label>
        {tr('Wake phrase')}
        <input
          maxLength={28}
          value={state.wake}
          onChange={(e) => update({ wake: e.target.value })}
          onBlur={() => {
            if (!/[a-zа-яіїєґё0-9]/i.test(state.wake)) update({ wake: 'HookSync' });
          }}
        />
      </label>
      <details>
        <summary style={{ cursor: 'pointer', fontWeight: 650 }}>
          {tr('Customize voice commands')}
        </summary>
        <div className="flow" style={{ marginTop: 14 }}>
          <small>
            {tr(
              'Choose a different phrase for each action. Say your wake phrase first. The original commands still work.'
            )}
          </small>
          {Object.entries({
            next: 'Next row',
            left: 'How many stitches left',
            read: 'Read',
            plus: 'Add stitch',
            minus: 'Undo',
          }).map(([action, label]) => (
            <label key={action}>
              {tr(label)}
              <input
                maxLength={40}
                placeholder={tr(label)}
                value={state.commands[action] || ''}
                onChange={(e) =>
                  update({ commands: { ...state.commands, [action]: e.target.value } })
                }
              />
            </label>
          ))}
        </div>
      </details>
      <div className="note">
        <b>{tr('Try saying')}</b>
        <p>
          “{tr(state.wake)}
          {tr(', start row 5”')}
          <br />“{tr(state.wake)}
          {tr(', how many stitches left?”')}
          <br />“{tr(state.wake)}
          {tr(', add stitch” or “')}
          {tr(state.wake)}
          {tr(', undo”')}
          <br />“{tr(state.wake)}
          {tr(', next row”, “')}
          {tr(state.wake)}
          {tr(', read” or “')}
          {tr(state.wake)}
          {tr(', stop”')}
        </p>
      </div>
      <label className="tick">
        <input
          type="checkbox"
          checked={state.narrate}
          onChange={(e) => update({ narrate: e.target.checked })}
        />
        <Volume2 />
        {tr('Read new rows at my pace while listening')}
      </label>
    </div>
  );
}
