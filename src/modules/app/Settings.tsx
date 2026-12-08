// Sheet S, settings (web/js/09-settings.js), in React.
import { useRef, useState } from 'react';
import { Fld, Sel } from './Forms';
import { SheetHead, Tab, TierChip, useAA, type Any } from './ui';

let rowKey = 0;

export function SettingsSheet() {
  const { A, changed } = useAA();
  const { DB } = A, m = DB.meta;
  const form = useRef<HTMLFormElement>(null);
  const [units, setUnits] = useState<{ k: number; u: string }[]>(() => DB.units.map((u: string) => ({ k: rowKey++, u })));
  const [sites, setSites] = useState<{ k: number; s: Any }[]>(() => DB.sites.map((s: Any) => ({ k: rowKey++, s })));
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const CV = A.customValues(), AL = DB.meta.aliases || {}, rows: Any[] = [];
  Object.keys(A.SEM).forEach(f => {
    const seen: Record<string, 1> = {};
    Object.keys(CV[f]).concat(Object.keys(AL[f] || {})).forEach(v => { if (seen[v] || A.SEM[f].list.indexOf(v) >= 0) return; seen[v] = 1; rows.push({ f, v, n: CV[f][v] || 0, m: (AL[f] || {})[v] || '' }); });
  });

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const el = form.current!, v = A.formVals(el), err: string[] = [];
    const $$ = (s: string, r: ParentNode = el) => Array.from(r.querySelectorAll(s)) as HTMLElement[];
    const val = (r: Element, s: string) => (r.querySelector(s) as HTMLInputElement).value;
    const chk = (r: Element, s: string) => (r.querySelector(s) as HTMLInputElement).checked;
    ['title', 'org', 'preparedBy', 'note'].forEach(k => { m[k] = (v[k] || '').trim(); });
    A.THRESHOLDS.forEach((x: Any) => { const n = A.num(v[x[0]]); if (n == null || n < 0) err.push(x[1] + ' must be a number of zero or more.'); else m[x[0]] = n; });
    A.TIER_ORDER.forEach((t: string) => {
      const T = m.tiers[t];
      T.name = (v['t_' + t + '_name'] || t).trim();
      ['weight', 'rto', 'rpo', 'restoreTestMonths'].forEach(k => { const n = A.num(v['t_' + t + '_' + k]); if (n == null || n < 0) err.push(t + ' ' + k + ' must be a number.'); else T[k] = n; });
      T.minBackup = v['t_' + t + '_minBackup']; T.dr = v['t_' + t + '_dr'];
    });
    /* units: rename carries through to applications; removal clears them */
    const us: string[] = [], uRen: Record<string, string> = {}, uDel: Record<string, 1> = {}, seenU: Record<string, 1> = {};
    $$('#utab .urow').forEach(r => {
      const o = r.getAttribute('data-orig') || '', n = val(r, '.uname').trim(), del = chk(r, '.udel');
      if (del) { if (o) uDel[o] = 1; return; } if (!n) { if (o) err.push('Unit "' + o + '" needs a name, or tick Remove.'); return; }
      if (seenU[n.toLowerCase()]) { err.push('Unit ' + n + ' is listed twice.'); return; } seenU[n.toLowerCase()] = 1; us.push(n); if (o && o !== n) uRen[o] = n;
    });
    const ss: Any[] = [], sRen: Record<string, string> = {}, sDel: Record<string, 1> = {}, seenS: Record<string, 1> = {};
    $$('#stab .srow').forEach(r => {
      const o = r.getAttribute('data-orig') || '', id = A.normId(val(r, '.sid')), del = chk(r, '.sdel');
      if (del) { if (o) sDel[o] = 1; return; } if (!id) { if (o || val(r, '.sname').trim()) err.push('Every site needs an ID, or tick Remove.'); return; }
      if (!A.ID_RE.test(id)) { err.push('Site ID ' + id + ' uses characters IDs cannot use.'); return; }
      if (seenS[id]) { err.push('Site ' + id + ' is listed twice.'); return; } seenS[id] = 1;
      ss.push({ id, name: val(r, '.sname').trim() || id, kind: A.canon(val(r, '.skind'), A.SITE_KINDS) || 'Other' }); if (o && o !== id) sRen[o] = id;
    });
    if (err.length) { setMsg({ ok: false, t: err.join(' ') }); return; }
    DB.apps.forEach((a: Any) => { if (uRen[a.unit]) a.unit = uRen[a.unit]; else if (uDel[a.unit]) a.unit = ''; });
    DB.assets.forEach((a: Any) => { if (sRen[a.site]) a.site = sRen[a.site]; else if (sDel[a.site]) a.site = ''; });
    DB.units = us; DB.sites = ss;
    const al: Record<string, Record<string, string>> = {};
    $$('#atab .arow').forEach(r => { const f = r.getAttribute('data-f')!, vv = r.getAttribute('data-v')!, mm = (r.querySelector('.amap') as HTMLSelectElement).value; if (mm) (al[f] = al[f] || {})[vv] = mm; });
    DB.meta.aliases = al;
    setUnits(us.map(u => ({ k: rowKey++, u }))); setSites(ss.map(s => ({ k: rowKey++, s })));
    changed();
    setMsg({ ok: true, t: 'Applied. Save from the bar to keep it.' });
  };
  const defaults = () => { A.THRESHOLDS.forEach((x: Any) => { DB.meta[x[0]] = A.DEF_META[x[0]]; }); DB.meta.tiers = A.clone(A.DEF_TIERS); changed(); };
  const num = (name: string, v: Any, step = 'any', min = '0', label?: string) => <input name={name} type="number" step={step} min={min} aria-label={label} defaultValue={v == null ? '' : v} />;
  // the form is uncontrolled, as the original's: a new revision of the register redraws it from scratch
  const stamp = JSON.stringify(m) + DB.units.length + DB.sites.length;

  return (
    <div className="page">
      <SheetHead n="S" title="Settings" lede="Everything the analyses use that is a judgement rather than a fact: tier policy, recovery assumptions and the thresholds behind each finding. Changes apply as unsaved edits; save from the bar to keep them." />
      <form id="setf" ref={form} onSubmit={apply} key={stamp}>
        <div className="fig"><Tab n="S.1" title="Title block" />
          <div className="fg sfg">
            <Fld label="Title" wide={2}><input name="title" type="text" defaultValue={m.title} /></Fld>
            <Fld label="Organisation" wide={2}><input name="org" type="text" defaultValue={m.org} /></Fld>
            <Fld label="Prepared by" wide={2}><input name="preparedBy" type="text" defaultValue={m.preparedBy} /></Fld>
            <Fld label="Note shown in the empty file panel" wide={2}><input name="note" type="text" defaultValue={m.note} /></Fld>
          </div></div>
        <div className="fig"><Tab n="S.2" title="Tier policy" cap="What each criticality tier needs. RTO and RPO apply when an application has none of its own. Weight drives weighted impact and exposure. Minimum backup, DR level and restore-test cadence drive the data protection checks on Sheet 05." />
          <table className="t opol"><thead><tr><th>Tier</th><th>Name</th><th>Weight</th><th>RTO, h</th><th>RPO, h</th><th>Minimum backup</th><th>DR level</th><th>Restore test, months</th></tr></thead>
            <tbody>{A.TIER_ORDER.map((t: string) => {
              const T = m.tiers[t];
              return <tr key={t}><td><TierChip t={t} /> {t}</td><td><input name={'t_' + t + '_name'} type="text" defaultValue={T.name} aria-label={'Tier ' + t + ' name'} /></td>
                <td>{num('t_' + t + '_weight', T.weight, 'any', '0', 'Tier ' + t + ' weight')}</td><td>{num('t_' + t + '_rto', T.rto, 'any', '0', 'Tier ' + t + ' RTO, hours')}</td><td>{num('t_' + t + '_rpo', T.rpo, 'any', '0', 'Tier ' + t + ' RPO, hours')}</td>
                <td><Sel name={'t_' + t + '_minBackup'} opts={A.BACKUP.filter((b: string) => b !== 'None' && b !== 'Vendor managed')} val={T.minBackup} label={'Tier ' + t + ' minimum backup'} /></td>
                <td><Sel name={'t_' + t + '_dr'} opts={['None', 'Cold', 'Warm', 'Hot']} val={T.dr} label={'Tier ' + t + ' DR level'} /></td>
                <td>{num('t_' + t + '_restoreTestMonths', T.restoreTestMonths, '1', '1', 'Tier ' + t + ' restore test, months')}</td></tr>;
            })}</tbody></table></div>
        <div className="fig"><Tab n="S.3" title="Thresholds and assumptions" />
          <div className="fg sfg">{A.THRESHOLDS.map((x: Any) => <Fld key={x[0]} label={x[1]} hint={x[2]}>{num(x[0], m[x[0]])}</Fld>)}</div></div>
        <div className="fig"><Tab n="S.4" title="Business units" cap="In map order. Renaming a unit renames it on every application; removing one in use clears it from those applications, which then show under No unit." />
          <table className="t units" id="utab"><thead><tr><th>Unit</th><th className="r">Applications</th><th>Remove</th></tr></thead>
            <tbody>{units.map(({ k, u }) => { const n = u ? DB.apps.filter((a: Any) => a.unit === u).length : 0; return (
              <tr key={k} className="urow" data-orig={u}><td><input type="text" className="uname" defaultValue={u} aria-label="Unit name" /></td><td className="r">{n}</td>
                <td><label className="ck"><input type="checkbox" className="udel" aria-label={'Remove ' + (u || 'new unit')} /> {n ? 'Remove, clear from ' + n : 'Remove'}</label></td></tr>); })}</tbody></table>
          <div className="acts"><button className="btn sm" type="button" id="uadd" onClick={() => setUnits(l => l.concat({ k: rowKey++, u: '' }))}>+ Unit</button></div></div>
        <div className="fig"><Tab n="S.5" title="Sites" cap="Changing a site ID changes it on every asset at that site; removing a site in use clears it from those assets." />
          <table className="t units" id="stab"><thead><tr><th>ID</th><th>Name</th><th>Kind</th><th className="r">Assets</th><th>Remove</th></tr></thead>
            <tbody>{sites.map(({ k, s }) => { const n = s.id ? DB.assets.filter((a: Any) => a.site === s.id).length : 0; return (
              <tr key={k} className="srow" data-orig={s.id}><td><input type="text" className="sid" defaultValue={s.id} aria-label="Site ID" style={{ maxWidth: 110 }} /></td>
                <td><input type="text" className="sname" defaultValue={s.name} aria-label="Site name" /></td>
                <td><input type="text" className="skind" list="dl-sitekind" defaultValue={s.kind || ''} aria-label="Site kind" /></td><td className="r">{n}</td>
                <td><label className="ck"><input type="checkbox" className="sdel" aria-label={'Remove ' + (s.id || 'new site')} /> {n ? 'Remove, clear from ' + n : 'Remove'}</label></td></tr>); })}</tbody></table>
          <datalist id="dl-sitekind">{A.uniq(A.SITE_KINDS.concat(DB.sites.map((s: Any) => s.kind).filter(Boolean))).map((k: string) => <option key={k} value={k} />)}</datalist>
          <div className="acts"><button className="btn sm" type="button" id="sadd" onClick={() => setSites(l => l.concat({ k: rowKey++, s: { id: '', name: '', kind: 'Other' } }))}>+ Site</button></div></div>
        <div className="fig"><Tab n="S.6" title="Your own values" cap="Every list accepts values of your own. Where a value feeds a calculation, say which built-in value it behaves like; until you do, the cautious default in brackets applies. Values only used for grouping and display (hosting, disposition, category, environment, vendor type, site kind) need nothing here." />
          {rows.length ? <table className="t units" id="atab"><thead><tr><th>Field</th><th>Your value</th><th className="r">Used on</th><th>Behaves like</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.f + ':' + r.v} className="arow" data-f={r.f} data-v={r.v}><td>{A.SEM[r.f].label}</td><td><b>{r.v}</b></td><td className="r">{r.n}</td>
              <td><Sel name="al" className="amap" opts={[['', 'Not set (' + A.SEM[r.f].def + ')']].concat(A.SEM[r.f].list.map((x: string) => [x, x]))} val={r.m} label={A.SEM[r.f].label + ' ' + r.v + ', behaves like'} /></td></tr>)}</tbody></table>
            : <p className="mono-muted">None yet. Type your own value in any form or CSV and it appears here.</p>}
        </div>
        <div className="ferr" id="serr">{msg ? (msg.ok ? <span className="good">{msg.t}</span> : msg.t) : null}</div>
        <div className="acts"><button className="btn pri" type="submit">Apply settings</button><button className="btn" type="button" id="sdef" onClick={defaults}>Restore default thresholds</button></div>
      </form>
    </div>);
}
