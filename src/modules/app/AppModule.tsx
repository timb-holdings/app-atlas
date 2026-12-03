// The Application Atlas inside The Atlas Series: its own sheets, in React, drawn
// one for one from web/js in the open source atlas. The atlas's engine and the
// pure parts of its sheets run unchanged (atlas.generated.js); the kit's shell
// loads the register from the client and hands every edit back.
import { createAppAtlas } from './atlas.generated';
import './atlas.generated.css';
import { DepsSheet, FindingsSheet, LifeSheet, OwnSheet, ResSheet } from './Analysis';
import { Dossier } from './Dossier';
import { AcceptForm, RecordForm } from './Forms';
import { ImportDialog } from './Import';
import { MapSheet } from './MapSheet';
import { RegisterSheet } from './Register';
import { ExportDialog } from './Report';
import { SettingsSheet } from './Settings';
import { TimeSheet } from './TimeSheet';
import { DataSheet, RevisionsSheet } from './Store';
import { Shell, type AtlasConfig, type ShellProps } from '../kit/Shell';
import { useAA, type Any } from './ui';

function Filters({ set }: { set(k: string, v: Any): void }) {
  const { A, st } = useAA();
  const DB = A.DB, classes = A.uniq(A.CLASSES.concat(DB.assets.map((a: Any) => a.class).filter(Boolean)));
  return <>
    <label>Unit <select id="funit" value={st.unit} onChange={e => set('unit', e.target.value)}><option value="">All</option>{DB.units.map((u: string) => <option key={u} value={u}>{u}</option>)}</select></label>
    <label>Tier <select id="ftier" value={st.tier} onChange={e => set('tier', e.target.value)}><option value="">All</option>{A.TIER_ORDER.map((t: string) => <option key={t} value={t}>{t + ' · ' + A.tierOf(t).name}</option>)}</select></label>
    <label className="filt-only">Class <select id="fcls" value={st.cls} onChange={e => set('cls', e.target.value)}><option value="">All</option>{classes.map((c: string) => <option key={c} value={c}>{c}</option>)}</select></label>
    <label className="filt-only">Site <select id="fsite" value={st.site} onChange={e => set('site', e.target.value)}><option value="">All</option>{DB.sites.map((s: Any) => <option key={s.id} value={s.id}>{s.id + ' · ' + s.name}</option>)}</select></label>
  </>;
}

const RecordFormC = ({ kind, id, close }: { kind: string; id: string | null; close(): void }) => <RecordForm kind={kind} id={id} close={close} />;

export const appAtlas: AtlasConfig = {
  id: 'app', dom: 'aa', create: createAppAtlas, plateKey: 'appatlas.plate',
  views: [['map', '01', 'Map'], ['register', '02', 'Register'], ['deps', '03', 'Dependencies'], ['life', '04', 'Lifecycle'], ['res', '05', 'Resilience'],
    ['own', '06', 'Owners, vendors, cost'], ['findings', '07', 'Findings'], ['time', '08', 'TIME quadrant'], ['revisions', '09', 'Revisions'], ['settings', 'S', 'Settings'], ['data', 'A', 'Data']],
  lbl: 'Drawing', sub: 'applications, services and inventory',
  kpis: A => {
    const K = A.kpiData(), DB = A.DB;
    return [
      ['apps', 'Applications', DB.apps.length, K.live.length + ' live', false, 'Open the application register'],
      ['spof', 'Single points', K.sp.length, 'no redundancy', K.sp.length > 0, 'Components whose failure alone stops a C1 or C2 application'],
      ['eos', 'Out of support', K.eos.length, 'carrying live apps', K.eos.length > 0, 'Unsupported or expired components that live applications rely on'],
      ['gaps', 'RTO or RPO gaps', K.gaps.length, 'of ' + K.live.length, K.gaps.length > 0, 'Applications whose achievable recovery misses the requirement'],
      ['findings', 'Findings', K.ch.length, 'crit. or high of ' + K.F.length + (K.acc ? ', ' + K.acc + ' accepted' : ''), K.ch.length > 0, 'Open findings; accepted risks are counted separately'],
      ['renew', 'Renewals', K.ren.length, 'need a decision', K.ren.some((c: Any) => { const s = A.contractState(c).sevKey; return s === 'due' || s === 'passed'; }), 'Contracts with notice due, passed or a renewal ahead']];
  },
  kpi: (A, k) => {
    if (k === 'apps') A.st.reg = 'apps'; if (k === 'findings') A.st.fsev = '';
    return ({ apps: 'register', spof: 'deps', eos: 'life', gaps: 'res', findings: 'findings', renew: 'own' } as Record<string, string>)[k] || 'register';
  },
  clearFilters: st => { st.q = ''; st.unit = ''; st.tier = ''; st.cls = ''; st.site = ''; st.flag = false; },
  Filters,
  count: A => { const DB = A.DB, v = DB.apps.filter(A.appPass).length, n = DB.apps.length; return v === n ? A.plural(n, 'application') + ', ' + A.plural(DB.services.length, 'service') + ', ' + A.plural(DB.assets.length, 'asset') : v + ' of ' + A.plural(n, 'application') + ' shown'; },
  addKinds: [['app', 'Application'], ['svc', 'Service'], ['asset', 'Asset'], ['vendor', 'Vendor'], ['contract', 'Contract']],
  importLabel: 'Import CSV',
  sheets: { map: MapSheet, register: RegisterSheet, deps: DepsSheet, life: LifeSheet, res: ResSheet, own: OwnSheet, findings: FindingsSheet, time: TimeSheet, revisions: RevisionsSheet, settings: SettingsSheet, data: DataSheet },
  sheetKey: (A, v) => v === 'settings' ? A.DB.units.join('|') + '#' + A.DB.sites.map((s: Any) => s.id).join('|') : v,
  Dossier, RecordForm: RecordFormC, AcceptForm, ImportDialog, ExportDialog
};

export function AppModule(p: ShellProps) { return <Shell cfg={appAtlas} {...p} />; }
