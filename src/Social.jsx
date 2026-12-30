import { useState } from 'react';
import { t as tr } from './i18n';
import { Trophy, Users, BookMarked, Image, Plus, Check, Trash2 } from 'lucide-react';

// Social and motivational features. Kept local-first: everything lives in the
// signed-in workspace's browser state, so no new server store is needed.

export function Social({ state, update, p }) {
  const [tab, setTab] = useState('Gallery');
  const [friend, setFriend] = useState('');
  const [note, setNote] = useState('');
  const social = state.social || {};
  const friends = social.friends || [];
  const challenges = social.challenges || [];
  const stitches = social.stitches || [];
  const gallery = social.gallery || [];

  function save(patch) {
    update({ social: { ...social, ...patch } });
  }
  function addFriend(e) {
    e.preventDefault();
    const name = friend.trim();
    if (!name || friends.some((f) => f.name.toLowerCase() === name.toLowerCase())) return;
    save({ friends: [...friends, { name, since: Date.now() }] });
    setFriend('');
  }
  function addStitch(e) {
    e.preventDefault();
    const name = note.trim();
    if (!name) return;
    save({ stitches: [...stitches, { name, at: Date.now() }] });
    setNote('');
  }
  function publish() {
    if (!p) return;
    save({
      gallery: [
        { name: p.name, photo: p.progressPhoto || '', at: Date.now(), project: p.id },
        ...gallery.filter((g) => g.project !== p.id),
      ],
    });
  }
  function join(id) {
    if (challenges.some((c) => c.id === id)) return;
    save({ challenges: [...challenges, { id, joined: Date.now(), startRow: p?.row || 1 }] });
  }
  function leave(id) {
    save({ challenges: challenges.filter((c) => c.id !== id) });
  }
  function progress() {
    if (!p || !p.rows?.length) return 0;
    return Math.min(100, Math.floor(((Math.max(0, p.row - 1)) / p.rows.length) * 100));
  }
  const challengeList = [
    { id: 'week', name: 'One project this week', days: 7 },
    { id: 'month', name: 'Finish a UFO this month', days: 30 },
    { id: 'stash', name: 'Use yarn from your stash', days: 14 },
  ];

  return (
    <div className="flow social-page">
      <div className="tools">
        {[
          ['Gallery', Image, 'Finished pieces and works in progress.'],
          ['Friends', Users, 'Follow each other’s progress.'],
          ['Stitch library', BookMarked, 'Patterns and techniques you love.'],
          ['Challenges', Trophy, 'Set a goal and keep the streak.'],
        ].map(([name, Icon, desc]) => (
          <button
            key={name}
            className={'tool social-card' + (tab === name ? ' current' : '')}
            onClick={() => setTab(name)}
          >
            <Icon size={22} />
            <div>
              <h3>{tr(name)}</h3>
              <p>{tr(desc)}</p>
            </div>
          </button>
        ))}
      </div>

      {tab === 'Friends' && (
        <section className="card flow">
          <h3>{tr('Knitting together')}</h3>
          <p>{tr('Add a friend to see their row progress. Everything stays in this browser.')}</p>
          <form className="row" onSubmit={addFriend}>
            <input
              value={friend}
              maxLength={40}
              placeholder={tr('Friend’s name')}
              onChange={(e) => setFriend(e.target.value)}
            />
            <button className="outline" disabled={!friend.trim()}>
              <Plus size={16} /> {tr('Add friend')}
            </button>
          </form>
          {friends.length === 0 && <p>{tr('No friends yet.')}</p>}
          {friends.map((f) => (
            <div className="between friend" key={f.name}>
              <div>
                <b>{f.name}</b>
                <small>
                  {tr('Shared progress · since ')}
                  {new Date(f.since).toLocaleDateString()}
                </small>
              </div>
              <button
                className="icon"
                aria-label={tr('Remove friend')}
                onClick={() => save({ friends: friends.filter((x) => x.name !== f.name) })}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === 'Gallery' && (
        <section className="card flow">
          <div className="between">
            <h3>{tr('Gallery')}</h3>
            <button className="outline" disabled={!p} onClick={publish}>
              <Plus size={16} /> {tr('Publish current project')}
            </button>
          </div>
          {gallery.length === 0 ? (
            <p>{tr('The gallery is empty. Publish a finished piece or a work in progress.')}</p>
          ) : (
            <div className="gallery-grid">
              {gallery.map((g) => (
                <figure key={g.project || g.at + g.name}>
                  {g.photo ? (
                    <img src={g.photo} alt={tr(g.name)} />
                  ) : (
                    <div className="no-photo">
                      <Image size={28} />
                    </div>
                  )}
                  <figcaption>
                    <b>{tr(g.name)}</b>
                    <small>{new Date(g.at).toLocaleDateString()}</small>
                  </figcaption>
                  <button
                    className="icon"
                    aria-label={tr('Remove from gallery')}
                    onClick={() => save({ gallery: gallery.filter((x) => x !== g) })}
                  >
                    <Trash2 size={14} />
                  </button>
                </figure>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'Stitch library' && (
        <section className="card flow">
          <h3>{tr('Stitch library')}</h3>
          <p>{tr('Save a pattern or technique you want to find again.')}</p>
          <form className="row" onSubmit={addStitch}>
            <input
              value={note}
              maxLength={80}
              placeholder={tr('Stitch, technique or pattern name')}
              onChange={(e) => setNote(e.target.value)}
            />
            <button className="outline" disabled={!note.trim()}>
              <Plus size={16} /> {tr('Save')}
            </button>
          </form>
          {stitches.length === 0 && <p>{tr('Nothing saved yet.')}</p>}
          <ul className="stitch-list">
            {stitches.map((s, i) => (
              <li key={s.name + i} className="between">
                <span>{s.name}</span>
                <button
                  className="icon"
                  aria-label={tr('Remove')}
                  onClick={() => save({ stitches: stitches.filter((_, n) => n !== i) })}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'Challenges' && (
        <section className="card flow">
          <h3>{tr('Challenges')}</h3>
          {challenges.length > 0 && (
            <div className="note">
              <b>{tr('Your active challenge')}</b>
              {challenges.map((c) => {
                const def = challengeList.find((x) => x.id === c.id);
                return (
                  <div key={c.id}>
                    <p>
                      {tr(def?.name || c.id)} · {progress()}%.
                      {progress() >= 100 && (
                        <b>
                          {' '}
                          <Check size={14} /> {tr('Done!')}
                        </b>
                      )}
                    </p>
                    <button className="link" onClick={() => leave(c.id)}>
                      {tr('Leave challenge')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {challengeList.map((c) => {
            const joined = challenges.some((x) => x.id === c.id);
            return (
              <div className="between" key={c.id}>
                <div>
                  <b>{tr(c.name)}</b>
                  <small> · {tr(c.days)} {tr('days')}</small>
                </div>
                {joined ? (
                  <span className="ok">
                    <Check size={14} /> {tr('Joined')}
                  </span>
                ) : (
                  <button className="outline" onClick={() => join(c.id)}>
                    {tr('Join')}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
