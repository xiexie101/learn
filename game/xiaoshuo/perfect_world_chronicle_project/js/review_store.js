/* === MODULE: LOCALSTORAGE REVIEW & REFLECTION STORE === */
const ReviewStore = (() => {
  const KEY = 'pw_chronicle_review_v1';
  let state = { marks: {}, notes: {} };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state = {
            marks: parsed.marks && typeof parsed.marks === 'object' ? parsed.marks : {},
            notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {}
          };
        }
      }
    } catch (_) {
      state = { marks: {}, notes: {} };
    }
    return state;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (_) {
      // Sandbox or quota fallback: keep in-memory state silently
    }
  }

  function getMark(eventId) {
    return state.marks[eventId] || { reviewed: false, tear: false, fire: false };
  }

  function toggleMark(eventId, field) {
    const cur = getMark(eventId);
    state.marks[eventId] = { ...cur, [field]: !cur[field] };
    save();
    return state.marks[eventId];
  }

  function getNote(eventId) {
    return state.notes[eventId] || '';
  }

  function setNote(eventId, text) {
    const clean = (text || '').trim();
    if (clean) state.notes[eventId] = text;
    else delete state.notes[eventId];
    save();
  }

  function getStats() {
    let reviewed = 0, tear = 0, fire = 0;
    Object.values(state.marks).forEach(m => {
      if (m.reviewed) reviewed++;
      if (m.tear) tear++;
      if (m.fire) fire++;
    });
    const notesCount = Object.keys(state.notes).length;
    return { reviewed, tear, fire, notesCount };
  }

  function exportJSON() {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      app: '完美世界·荒天帝编年史个人复盘记录',
      ...state
    }, null, 2);
  }

  function importJSON(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('无效的复盘 JSON 格式');
    state = {
      marks: parsed.marks && typeof parsed.marks === 'object' ? parsed.marks : {},
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {}
    };
    save();
    return getStats();
  }

  load();
  return { getMark, toggleMark, getNote, setNote, getStats, exportJSON, importJSON };
})();
