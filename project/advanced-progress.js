/* Phase 5E.6-B2: separate, versioned advanced chamber progress.
 * Saved in this browser only. Does not touch four-chamber progress.
 */
(function (host) {
  'use strict';
  const KEY = 'burial-shaft:advanced-hoist:v1';
  const VERSION = 1;
  function validAttempt(a) {
    return a && a.result === 'accepted' &&
      Number.isFinite(a.preservation) && a.preservation >= 0 && a.preservation <= 100 &&
      Number.isFinite(a.time) && a.time >= 0 &&
      Number.isInteger(a.impacts) && a.impacts >= 0 &&
      typeof a.grade === 'string' && a.grade.length > 0;
  }
  function cleanRecord(x) {
    if (!x || x.version !== VERSION || x.chamberId !== 'advanced-hoist' ||
        !Number.isInteger(x.completions) || x.completions < 1 ||
        !validAttempt(x.best) || !validAttempt(x.latest)) return null;
    return Object.freeze({version: VERSION, chamberId: 'advanced-hoist',
      completions: x.completions,
      best: Object.freeze({...x.best}),
      latest: Object.freeze({...x.latest})});
  }
  function read(storage) {
    try {return cleanRecord(JSON.parse(storage.getItem(KEY)));}
    catch (_) {return null;}
  }
  function attemptSummary(a) {
    return {result:'accepted', preservation:a.preservation, time:a.time,
      impacts:a.impacts, grade:a.grade};
  }
  function better(a, b) {
    // Preservation is primary; faster time and fewer impacts break ties.
    if (a.preservation !== b.preservation) return a.preservation > b.preservation;
    if (a.time !== b.time) return a.time < b.time;
    return a.impacts < b.impacts;
  }
  function record(accepted, storage) {
    if (!validAttempt(accepted)) return {saved:false, reason:'not-accepted'};
    const old=read(storage);
    const latest=attemptSummary(accepted);
    const next={version:VERSION,chamberId:'advanced-hoist',
      completions: (old?.completions||0)+1,
      latest, best:old && !better(latest,old.best) ? {...old.best} : {...latest}};
    try {storage.setItem(KEY,JSON.stringify(next));return {saved:true,record:cleanRecord(next)};}
    catch (_) {return {saved:false,reason:'storage-unavailable'};}
  }
  function storage() {try {return host.localStorage;}catch(_){return null;}}
  function load() {const s=storage(); return s ? read(s) : null;}
  function saveAccepted(a) {const s=storage();return s ? record(a,s) : {saved:false,reason:'storage-unavailable'};}
  host.BurialAdvancedProgress = Object.freeze({KEY, read, record, load, saveAccepted});
})(window);
