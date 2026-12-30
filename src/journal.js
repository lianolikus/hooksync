// Project journal: snapshots of progress, materials and notes, so the maker
// can return to an earlier state. Stored with the project in localStorage.
// Photos are kept once on the project (progressPhoto) and referenced by a
// flag here, so the journal does not multiply image data 40 times.

export const JOURNAL_LIMIT = 40;

export function snapshotOf(project) {
  return {
    at: new Date().toISOString(),
    row: project.row || 1,
    stitch: project.stitch || 0,
    done: !!project.done,
    hook: project.hook || '',
    yarn: project.yarn || '',
    size: project.size || '',
    notes: project.notes || '',
    photo: !!project.progressPhoto,
  };
}

export function sameSnapshot(a, b) {
  if (!a || !b) return false;
  return (
    a.row === b.row &&
    a.stitch === b.stitch &&
    !!a.done === !!b.done &&
    (a.hook || '') === (b.hook || '') &&
    (a.yarn || '') === (b.yarn || '') &&
    (a.notes || '') === (b.notes || '') &&
    !!a.photo === !!b.photo
  );
}

// Newest first. Avoids storing an identical entry back to back (each stitch
// click would otherwise flood the journal) and keeps the list bounded.
export function pushSnapshot(journal, project) {
  const next = snapshotOf(project);
  const list = journal || [];
  // Same row and settings: just update the top entry's stitch count, so
  // clicking +1/+1 does not fill the journal with near-identical states.
  if (list[0] && sameContext(list[0], next)) {
    if (sameSnapshot(list[0], next)) return list;
    return [next, ...list.slice(1)];
  }
  return [next, ...list].slice(0, JOURNAL_LIMIT);
}

function sameContext(a, b) {
  return (
    a.row === b.row &&
    !!a.done === !!b.done &&
    (a.hook || '') === (b.hook || '') &&
    (a.yarn || '') === (b.yarn || '') &&
    (a.size || '') === (b.size || '') &&
    (a.notes || '') === (b.notes || '') &&
    !!a.photo === !!b.photo
  );
}

// Restores the saved state. A snapshot taken with a photo keeps whatever
// photo is on the project now; a snapshot taken without one clears it.
export function restoreSnapshot(project, snap) {
  return {
    ...project,
    row: Math.min(Math.max(1, snap.row || 1), project.rows.length || 1),
    stitch: Math.max(0, snap.stitch || 0),
    done: !!snap.done,
    hook: snap.hook || '',
    yarn: snap.yarn || '',
    size: snap.size || '',
    notes: snap.notes || '',
    progressPhoto: snap.photo ? project.progressPhoto || '' : '',
  };
}

export function journalLabel(snap) {
  if (snap.done) return 'Finished';
  return 'Row ' + (snap.row || 1);
}
