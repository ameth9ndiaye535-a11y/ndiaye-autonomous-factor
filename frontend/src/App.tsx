import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Box, CheckCircle2, Factory, Gauge, PackageCheck, RefreshCw, ShieldCheck, Thermometer, Zap, ClipboardList, Settings2 } from "lucide-react";

type Station = { id:string; name:string; state:"running"|"stopped"; speed_pct:number; temperature_c:number };
type Snapshot = {
  mode:string; line_name:string;
  production:{ produced:number; target:number; rejected:number; progress_pct:number };
  oee_pct:number; availability_pct:number; performance_pct:number; quality_pct:number;
  stations:Station[];
};
type HistoryPoint = { timestamp:string; production:{produced:number;rejected:number}; oee_pct:number; quality_pct:number };
type Page = "overview" | "production" | "equipment" | "alerts";
const API="http://127.0.0.1:8000";
const fallbackStations:Station[] = [
  {id:"conveyor",name:"Convoyeur",state:"running",speed_pct:0,temperature_c:0},
  {id:"filler",name:"Remplissage",state:"running",speed_pct:0,temperature_c:0},
  {id:"capper",name:"Bouchonnage",state:"running",speed_pct:0,temperature_c:0},
  {id:"labeler",name:"Étiquetage",state:"running",speed_pct:0,temperature_c:0},
  {id:"packer",name:"Emballage",state:"running",speed_pct:0,temperature_c:0}
];

export default function App() {
  const [data,setData]=useState<Snapshot|null>(null);
  const [error,setError]=useState("");
  const [updated,setUpdated]=useState("Connexion...");
  const [page,setPage]=useState<Page>("overview");
  const [history,setHistory]=useState<HistoryPoint[]>([]);
  const [smartAlerts,setSmartAlerts]=useState<{level:string;station:string;title:string;message:string}[]>([]);
  async function refresh() {
    try {
      const response=await fetch(API+"/api/line");
      if(!response.ok) throw new Error("API indisponible");
      setData(await response.json()); setError("");
      const [h,a]=await Promise.all([fetch(API+"/api/history"),fetch(API+"/api/alerts")]);
      if(h.ok) setHistory((await h.json()).points ?? []);
      if(a.ok) setSmartAlerts((await a.json()).alerts ?? []);
      setUpdated(new Date().toLocaleTimeString("fr-FR"));
    } catch { setError("API non connectée. Démarre FastAPI dans un autre terminal."); }
  }
  useEffect(()=>{ void refresh(); const timer=window.setInterval(()=>void refresh(),3000); return ()=>window.clearInterval(timer); },[]);
  const stations=data?.stations ?? fallbackStations;
  const title:Record<Page,string>={overview:"Vue générale",production:"Production",equipment:"Équipements",alerts:"Alertes"};
  const stopped=stations.filter(s=>s.state==="stopped");
  return <div className="layout">
    <aside className="sidebar">
      <div className="brand"><span className="brand-icon"><Factory size={22}/></span><div><b>NDIAYE</b><small>INDUSTRIAL SYSTEMS</small></div></div>
      <p className="nav-caption">SUPERVISION</p>
      <button className={page==="overview"?"nav active":"nav"} onClick={()=>setPage("overview")}><Gauge size={17}/> Vue générale</button>
      <button className={page==="production"?"nav active":"nav"} onClick={()=>setPage("production")}><Activity size={17}/> Production</button>
      <button className={page==="equipment"?"nav active":"nav"} onClick={()=>setPage("equipment")}><Box size={17}/> Équipements</button>
      <button className={page==="alerts"?"nav active":"nav"} onClick={()=>setPage("alerts")}><AlertTriangle size={17}/> Alertes{stopped.length>0&&<span className="nav-count">{stopped.length}</span>}</button>
      <div className="sidebar-bottom"><span className="avatar">NA</span><div><b>Opérateur</b><small>Mode démonstration</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div>USINE <span>/</span> CONDITIONNEMENT <span>/</span> <b>{title[page].toUpperCase()}</b></div><div className="top-right"><span className="simulation"><i/> SIMULATION ACTIVE</span><button onClick={()=>void refresh()} aria-label="Actualiser"><RefreshCw size={16}/></button><span className="avatar">A</span></div></header>
      <section className="heading"><div><p className="eyebrow">INDUSTRIAL INTELLIGENCE PLATFORM</p><h1>{page==="overview"?"Centre de supervision":title[page]}</h1><p className="sub">{page==="overview"?"Surveillez les performances de votre ligne de conditionnement.":page==="production"?"Suivez les volumes, les objectifs et la qualité de production.":page==="equipment"?"Consultez l'état et les mesures des cinq postes simulés.":"Consultez les événements et les anomalies de la ligne."}</p></div><span className="updated">Dernière actualisation · {updated}</span></section>
      {error && <div className="error"><AlertTriangle size={17}/>{error}</div>}
      <section className="line-banner"><span className="line-icon"><Factory size={25}/></span><div><small>INSTALLATION SURVEILLÉE</small><b>{data?.line_name ?? "Ligne de conditionnement 01"}</b></div><span className="line-live"><i/>{data ? "DONNÉES ACTIVES" : "EN ATTENTE"}</span><span className="line-note"><Zap size={15}/> 5 postes simulés</span></section>
      {page==="overview" && <Overview data={data} stations={stations}/>}
      {page==="production" && <Production data={data} history={history}/>}
      {page==="equipment" && <Equipment stations={stations}/>}
      {page==="alerts" && <Alerts stopped={stopped} updated={updated} smartAlerts={smartAlerts}/>}
      <footer><span>© 2026 NDIAYE AUTONOMOUS FACTORY</span><span>PROTOTYPE 0.2.0 · DONNÉES SIMULÉES · AUCUNE MACHINE RÉELLE CONNECTÉE</span></footer>
    </main>
  </div>;
}
function Metric({label,value,suffix,icon,green,blue}:{label:string;value:string|number|undefined;suffix:string;icon:React.ReactNode;green?:boolean;blue?:boolean}) {
  return <article className="metric"><div className="metric-top"><span>{label}</span><i className={green?"green":blue?"blue":""}>{icon}</i></div><strong>{value ?? "—"}<small>{suffix}</small></strong><p><i/> Mesure simulée</p></article>;
}
function Overview({data,stations}:{data:Snapshot|null;stations:Station[]}) {
  return <>
    <div className="section-head"><div><small>PERFORMANCE INDUSTRIELLE</small><h2>Indicateurs clés</h2></div><span>Actualisation automatique · 3 secondes</span></div>
    <section className="metrics">
      <Metric label="TRS / OEE" value={data?.oee_pct} suffix="%" icon={<Gauge size={17}/>}/>
      <Metric label="PRODUCTION" value={data?.production.produced.toLocaleString("fr-FR")} suffix=" unités" icon={<PackageCheck size={17}/>} green/>
      <Metric label="DISPONIBILITÉ" value={data?.availability_pct} suffix="%" icon={<CheckCircle2 size={17}/>} blue/>
      <Metric label="QUALITÉ" value={data?.quality_pct} suffix="%" icon={<ShieldCheck size={17}/>}/>
    </section>
    <section className="panels">
      <article className="panel"><div className="panel-title"><div><small>SUIVI DE LOT</small><h2>Progression de production</h2></div><span className="tag">EN COURS</span></div>
        <div className="quantity"><b>{data?.production.produced.toLocaleString("fr-FR") ?? "—"}</b><span>/ {data?.production.target.toLocaleString("fr-FR") ?? "1 000"} unités</span></div>
        <div className="progress"><span style={{width:(data?.production.progress_pct ?? 0)+"%"}}/></div>
        <div className="progress-label"><span>Avancement</span><b>{data?.production.progress_pct ?? 0}%</b></div>
        <div className="mini-stats"><div><small>Rejets qualité</small><b className="warning">{data?.production.rejected ?? "—"} unités</b></div><div><small>Performance</small><b>{data?.performance_pct ?? "—"}%</b></div><div><small>Mode</small><b className="gold">Simulation</b></div></div>
      </article>
      <article className="panel"><div className="panel-title"><div><small>CENTRE DE NOTIFICATIONS</small><h2>Événements récents</h2></div><AlertTriangle size={18}/></div>
        <div className="notice"><span><Activity size={17}/></span><div><b>Données de démonstration</b><p>Les mesures sont générées par le simulateur logiciel.</p><small>Information système · Maintenant</small></div></div>
        <div className="notice-foot"><i/> Surveillance active</div>
      </article>
    </section>
    <div className="section-head station-heading"><div><small>PROCESSUS DE CONDITIONNEMENT</small><h2>État des postes de travail</h2></div><span>Flux de production · 01 → 05</span></div>
    <section className="stations">{stations.map((s,index)=><StationCard key={s.id} station={s} index={index}/>)}</section>
  </>;
}
function Production({data,history}:{data:Snapshot|null;history:HistoryPoint[]}) {
  const p=data?.production;
  return <>
    <div className="section-head"><div><small>RÉSULTATS DU LOT EN COURS</small><h2>Suivi de production</h2></div><span>Valeurs simulées en direct</span></div>
    <section className="metrics">
      <Metric label="UNITÉS PRODUITES" value={p?.produced.toLocaleString("fr-FR")} suffix=" unités" icon={<PackageCheck size={17}/>} green/>
      <Metric label="OBJECTIF DU LOT" value={p?.target.toLocaleString("fr-FR")} suffix=" unités" icon={<ClipboardList size={17}/>}/>
      <Metric label="UNITÉS REJETÉES" value={p?.rejected} suffix=" unités" icon={<AlertTriangle size={17}/>}/>
      <Metric label="TAUX DE QUALITÉ" value={data?.quality_pct} suffix="%" icon={<ShieldCheck size={17}/>} blue/>
    </section>
    <article className="panel production-panel"><div className="panel-title"><div><small>AVANCEMENT</small><h2>Progression de l'objectif</h2></div><span className="tag">LOT EN COURS</span></div>
      <div className="quantity"><b>{p?.progress_pct ?? 0}%</b><span>de l'objectif atteint</span></div>
      <div className="progress large-progress"><span style={{width:(p?.progress_pct ?? 0)+"%"}}/></div>
      <div className="progress-label"><span>{p?.produced ?? 0} unités produites</span><b>Objectif : {p?.target ?? 1000}</b></div>
    </article>
    <article className="panel production-panel"><div className="panel-title"><div><small>HISTORIQUE EN DIRECT</small><h2>Évolution de la production</h2></div><span className="tag">{history.length} MESURES</span></div><ProductionChart history={history}/><p className="chart-note">Historique temporaire conservé en mémoire pendant que le serveur fonctionne (maximum 120 mesures).</p></article>
    <div className="report-actions"><button className="report-button" onClick={()=>window.open(API+"/api/report.pdf","_blank")}><ClipboardList size={16}/> Télécharger le rapport PDF</button></div>
    <div className="info-strip"><PackageCheck size={19}/><div><b>Cycle de production simulé</b><p>Les compteurs évoluent automatiquement à partir des données générées par le simulateur logiciel.</p></div></div>
  </>;
}
function StationCard({station:s,index}:{station:Station;index:number}) {
  return <article className="station"><div className="station-top"><small>0{index+1}</small><span className={s.state==="running"?"running":"stopped"}><i/>{s.state==="running"?"EN MARCHE":"À L'ARRÊT"}</span></div><div className="machine"><Box size={26}/></div><h3>{s.name}</h3><div className="readings"><span><Activity size={13}/> Vitesse <b>{s.speed_pct}%</b></span><span><Thermometer size={13}/> Temp. <b>{s.temperature_c}°C</b></span></div></article>;
}
function Equipment({stations}:{stations:Station[]}) {
  return <>
    <div className="section-head"><div><small>ÉTAT DES INSTALLATIONS</small><h2>Postes de conditionnement</h2></div><span>{stations.filter(s=>s.state==="running").length} / {stations.length} en marche</span></div>
    <section className="stations equipment-grid">{stations.map((s,index)=><StationCard key={s.id} station={s} index={index}/>)}</section>
    <div className="info-strip"><Settings2 size={19}/><div><b>Supervision en lecture seule</b><p>Cette version affiche les mesures simulées. Elle ne commande aucun équipement physique.</p></div></div>
  </>;
}
function Alerts({stopped,updated,smartAlerts}:{stopped:Station[];updated:string;smartAlerts:{level:string;station:string;title:string;message:string}[]}) {
  return <>
    <div className="section-head"><div><small>CENTRE DE NOTIFICATIONS</small><h2>Événements de la ligne</h2></div><span>Actualisé · {updated}</span></div>
    {stopped.length===0 ? <div className="alert-card success-alert"><span><CheckCircle2 size={21}/></span><div><b>Aucune anomalie détectée dans la simulation</b><p>Les cinq postes simulés sont actuellement indiqués comme en marche.</p><small>ÉTAT DU SYSTÈME · SURVEILLANCE ACTIVE</small></div></div> :
      <div className="alert-list">{stopped.map(s=><div className="alert-card warning-alert" key={s.id}><span><AlertTriangle size={21}/></span><div><b>Poste à l'arrêt : {s.name}</b><p>Le simulateur signale un arrêt de ce poste. Vérifiez les données de démonstration.</p><small>ANOMALIE SIMULÉE · {updated}</small></div></div>)}</div>}
    {smartAlerts.length>0 && <div className="alert-list">{smartAlerts.map((a,i)=><div className={a.level==="critical"?"alert-card warning-alert":"alert-card"} key={i}><span><AlertTriangle size={21}/></span><div><b>{a.title} · {a.station}</b><p>{a.message}</p><small>ANALYSE AUTOMATISÉE PAR RÈGLES · SIMULATION</small></div></div>)}</div>}
    <div className="info-strip"><Activity size={19}/><div><b>Événement d'information</b><p>Les données de cette plateforme proviennent du simulateur logiciel et ne représentent pas une installation industrielle réelle.</p></div></div>
  </>;
}
function ProductionChart({history}:{history:HistoryPoint[]}) {
  if(history.length<2) return <div className="chart-empty">Collecte des premières mesures… Le graphique apparaîtra après quelques actualisations.</div>;
  const values=history.slice(-40).map(p=>p.production.produced);
  const min=Math.min(...values)-10, max=Math.max(...values)+10, range=Math.max(1,max-min);
  const points=values.map((v,i)=>({x:12+i*276/Math.max(1,values.length-1),y:94-(v-min)*78/range}));
  const path=points.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1)).join(" ");
  return <div className="chart-wrap"><svg viewBox="0 0 300 110" role="img" aria-label="Courbe de production simulée"><path d="M12 16H288 M12 55H288 M12 94H288" className="chart-grid"/><path d={path} className="chart-line"/>{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="2.2" className="chart-dot"/>)}</svg><div className="chart-legend"><span>Dernières mesures</span><b>{values[values.length-1].toLocaleString("fr-FR")} unités</b></div></div>;
}
