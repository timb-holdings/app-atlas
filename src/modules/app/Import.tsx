// CSV import (web/js/10-import.js), in React. The atlas's own planImport does the work.
import { useRef, useState } from 'react';
import { Fld, Modal, Sel } from './Forms';
import { useAA, type Any } from './ui';

export function ImportDialog({ close }: { close(): void }) {
  const { A, changed, flash, desktop, saveFile, openText } = useAA();
  const form = useRef<HTMLFormElement>(null);
  const [plan, setPlan] = useState<Any>(null);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [opened, setOpened] = useState<string | null>(null);
  const template = async (k: string) => {
    try { const p = await saveFile('template-' + A.CSV_KIND_NAME[k] + '.csv', A.templateCSV(k)); setErr(''); if (p) setNote(desktop ? 'Saved ' + p + '.' : 'Exported ' + p + '.'); }
    catch (e) { setErr(String(e)); }
  };
  const readText = (): Promise<string> => {
    const el = form.current!, f = (el.querySelector('input[name=file]') as HTMLInputElement | null)?.files?.[0], t = (el.querySelector('textarea[name=text]') as HTMLTextAreaElement).value;
    if (f) return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(f); });
    if (opened) return Promise.resolve(opened);
    return Promise.resolve(t);
  };
  const preview = (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setNote('');
    readText().then(text => {
      if (!String(text || '').trim()) { setErr('Choose a file or paste some CSV.'); return; }
      const p = A.planImport(text, (form.current!.querySelector('select[name=kind]') as HTMLSelectElement).value);
      if (p.error) { setErr(p.error); setPlan(null); return; }
      setPlan(p);
    }, er => setErr('Could not read the file: ' + er));
  };
  const go = () => {
    if (!plan || plan.error || plan.blocked) return;
    const n = plan.add + plan.upd; plan.db.history = A.DB.history; A.DB = plan.db;
    close(); changed(); flash('Imported ' + A.plural(n, 'row') + ' as unsaved changes.');
  };
  const choose = async () => { const t = await openText('Choose a CSV file', '*.csv'); if (t) setOpened(t); };
  return (
    <Modal>
      <div className="mhd"><span className="sn">IMPORT</span><h3>Import from CSV</h3></div>
      <form id="imf" ref={form} onSubmit={preview}>
        <div className="fg">
          <Fld label="File" wide={2}>{desktop ? <button type="button" className="btn" onClick={choose}>{opened ? 'File loaded (' + opened.split(/\n/).length + ' lines)' : 'Choose a CSV file'}</button> : <input type="file" name="file" accept=".csv,text/csv" />}</Fld>
          <Fld label="The file holds" wide={2}><Sel name="kind" opts={[['auto', 'Work it out from the headings'], ['app', 'Applications'], ['svc', 'Services'], ['asset', 'Inventory'], ['vendor', 'Vendors'], ['contract', 'Contracts']]} val="auto" /></Fld>
          <Fld label="Or paste CSV here" wide={4}><textarea name="text" rows={5} placeholder="Header row first" /></Fld>
        </div>
        {desktop ? null : <p className="rule-note">The file is read here. Nothing is uploaded.</p>}
        <p className="rule-note">Rows match existing records by ID, then by name; empty cells leave values alone. Dependencies are IDs or names separated by semicolons; names nobody recognises become stub assets to fill in. Vendors, units and sites that do not exist yet are created. Nothing changes until you apply, and then only as unsaved edits.</p>
        <div className="macts" style={{ paddingTop: 0 }}><span className="mono-muted">Templates:</span>{['app', 'svc', 'asset', 'vendor', 'contract'].map(k => <button key={k} className="btn sm" type="button" onClick={() => template(k)}>{A.CSV_KIND_NAME[k]}</button>)}</div>
        <div id="iprev">
          {note ? <div className="iprev good">{note}</div> : null}
          {plan ? <div className="iprev"><b>{A.CSV_KIND_NAME[plan.kind]}</b>: {A.plural(plan.rows, 'row')}, {A.plural(plan.cols, 'column')} recognised. {A.plural(plan.add, 'new record')}, {A.plural(plan.upd, 'update')}.
            {plan.stubs.length ? <><br />{A.plural(plan.stubs.length, 'stub asset')} for unknown dependencies: {plan.stubs.slice(0, 8).join(', ') + (plan.stubs.length > 8 ? '…' : '')}</> : null}
            {plan.made.length ? <><br />Also created: {plan.made.slice(0, 8).join(', ') + (plan.made.length > 8 ? '…' : '')}</> : null}
            {plan.warn.length ? <ul className="iw">{plan.warn.slice(0, 40).map((w: string, i: number) => <li key={i} className="bad">{w}</li>)}</ul> : null}
            {plan.blocked ? <p className="bad">The register would not validate after this import, so it cannot be applied. Fix the rows above and try again.</p> : null}
          </div> : null}
        </div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn" type="submit">Preview</button>
          <button className="btn pri" type="button" disabled={!plan || plan.blocked} onClick={go}>Apply import</button></div>
      </form>
    </Modal>);
}
