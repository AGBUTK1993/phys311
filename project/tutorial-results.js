/* Phase 5E.6-C3: tutorial delivery measurements, separate from advanced preservation.
 * Only successful deliveries are recorded. Existing completed-ID storage stays intact.
 */
(function(host){
  'use strict';
  const KEY='burial-shaft:tutorial-delivery-results:v1';
  const IDS=Object.freeze(['first-delivery','return-passage','steady-hands','upper-gallery','claw-labyrinth','sarcophagus-lift']);
  const validId=id=>IDS.includes(id);
  const validAttempt=a=>!!a&&validId(a.chamberId)&&
    Number.isFinite(a.time)&&a.time>=0&&
    Number.isFinite(a.peakTension)&&a.peakTension>=0&&
    Number.isFinite(a.maxSwingDegrees)&&a.maxSwingDegrees>=0&&a.maxSwingDegrees<=360;
  const cleanAttempt=a=>Object.freeze({chamberId:a.chamberId,time:a.time,
    peakTension:a.peakTension,maxSwingDegrees:a.maxSwingDegrees,
    ...(Number.isInteger(a.score)&&a.score>=0&&a.score<=100?{score:a.score}:{})});
  function cleanRecord(value){
    if(!value||value.version!==1||!value.chambers||typeof value.chambers!=='object'||Array.isArray(value.chambers))return null;
    const chambers=Object.create(null);
    for(const id of IDS){
      const entry=value.chambers[id];
      if(entry===undefined)continue;
      if(!entry||!Number.isInteger(entry.deliveries)||entry.deliveries<1||
        !validAttempt(entry.best)||!validAttempt(entry.latest)||
        entry.best.chamberId!==id||entry.latest.chamberId!==id)return null;
      chambers[id]=Object.freeze({deliveries:entry.deliveries,
        best:cleanAttempt(entry.best),latest:cleanAttempt(entry.latest)});
    }
    return Object.freeze({version:1,chambers:Object.freeze(chambers)});
  }
  function read(storage){
    try{const text=storage.getItem(KEY);return text===null?null:cleanRecord(JSON.parse(text));}
    catch(_){return null;}
  }
  function better(a,b){
    // Time is a descriptive personal best, not a physics quality or preservation grade.
    return a.time<b.time || (a.time===b.time&&a.peakTension<b.peakTension);
  }
  function record(attempt,storage){
    if(!validAttempt(attempt))return Object.freeze({saved:false,reason:'invalid-attempt'});
    const old=read(storage);
    const id=attempt.chamberId;
    const latest=cleanAttempt(attempt);
    const previous=old?.chambers[id];
    const best=previous&&!better(latest,previous.best)?previous.best:latest;
    const chambers={...(old?.chambers||{})};
    chambers[id]={deliveries:(previous?.deliveries||0)+1,best,latest};
    const next={version:1,chambers};
    try{
      storage.setItem(KEY,JSON.stringify(next));
      return Object.freeze({saved:true,record:cleanRecord(next)});
    }catch(_){return Object.freeze({saved:false,reason:'storage-unavailable'});}
  }
  function getStorage(){try{return host.localStorage;}catch(_){return null;}}
  function load(){const s=getStorage();return s?read(s):null;}
  function saveDelivered(a){const s=getStorage();return s?record(a,s):{saved:false,reason:'storage-unavailable'};}
  host.BurialTutorialResults=Object.freeze({KEY,IDS,read,record,load,saveDelivered});
})(window);
