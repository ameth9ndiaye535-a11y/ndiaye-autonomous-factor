import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Box, CheckCircle2, Factory, Gauge, PackageCheck, RefreshCw, ShieldCheck, Thermometer, Zap } from "lucide-react";

type Station = { id:string; name:string; state:"running"|"stopped"; speed_pct:number; temperature_c:number };
type Snapshot = {
  mode:string; line_name:string;
  production:{ produced:number; target:number; rejected:number; progress_pct:number };
  oee_pct:number; availability_pct:number; performance_pct:number; quality_pct:number;
  stations:Station[];
};
const API="http://127.0.0.1:8000";

export default function App() {
  const [data,setData]=useState<Snapshot|null>(null);
  const [error,setError]=useState("");
  const [updated,setUpdated]=useState("Connexion...");
  async function refresh() {
    try {
      const response=await fetch(API+"/api/line");
      if(!response.ok) throw new Error("API indisponible");
      setData(await response.json()); setError("");
      setUpdated(new Date().toLocaleTimeString("fr-FR"));
    } catch { setError("API non connectée. Démarre FastAPI dans un autre terminal."); }
  }
  useEffect(()=>{ void refresh(); const timer=window.setInterval(()=>void refresh(),3000); return ()=>window.clearInterval(timer); },[]);
  const stations=data?.stations ?? [
    {id:"conveyor",name:"Convoyeur",state:"running" as const,speed_pct:0,temperature_c:0},
    {id:"filler",name:"Remplissage",state:"running" as const,speed_pct:0,temperature_c:0},
    {id:"capper",name:"Bouchonnage",state:"running" as const,speed_pct:0,temperature_c:0},
    {id:"labeler",name:"Étiquetage",state:"running" as const,speed_pct:0,temperature_c:0},
    {id:"packer",name:"Emballage",state:"running" as const,speed_pct:0,temperature_c:0}
  ];
  return <div className="layout">
    <aside className="sidebar">
      <div className="brand"><span className="brand-icon"><Factory size={22}/></span><div><b>NDIAYE</b><small>INDUSTRIAL SYSTEMS</small></div></div>
      <p className="nav-caption">SUPERVISION</p>
      <div className="nav active"><Gauge size={17}/> Vue générale</div>
      <div className="nav"><Activity size={17}/> Production</div>
      <div className="nav"><Box size={17}/> Équipements</div>
      <div className="nav"><AlertTriangle size={17}/> Alertes</div>
      <div className="sidebar-bottom"><span className="avatar">NA</span><div><b>Opérateur</b><small>Mode démonstration</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div>USINE <span>/</span> CONDITIONNEMENT <span>/</span> <b>VUE GÉNÉRALE</b></div><div className="top-right"><span className="simulation"><i/> SIMULATION ACTIVE</span><button onClick={()=>void refresh()} aria-label="Actualiser"><RefreshCw size={16}/></button><span className="avatar">A</span></div></header>
      <section className="heading"><div><p className="eyebrow">INDUSTRIAL INTELLIGENCE PLATFORM</p><h1>Centre de supervision</h1><p className="sub">Surveillez les performances de votre ligne de conditionnement.</p></div><span className="updated">Dernière actualisation · {updated}</span></section>
      {error && <div className="error"><AlertTriangle size={17}/>{error}</div>}
      <section className="line-banner"><span className="line-icon"><Factory size={25}/></span><div><small>INSTALLATION SURVEILLÉE</small><b>{data?.line_name ?? "Ligne de conditionnement 01"}</b></div><span className="line-live"><i/>{data ? "DONNÉES ACTIVES" : "EN ATTENTE"}</span><span className="line-note"><Zap size={15}/> 5 postes simulés</span></section>
      <div className="section-head"><div><small>PERFORMANCE INDUSTRIELLE</small><h2>Indicateurs clés</h2></div><span>Actualisation automatique · 3 secondes</span></div>
      <section className="metrics">
        <Metric label="TRS / OEE" value={data?.oee_pct} suffix="% " icon={<Gauge size={17}/>}/>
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
      <section className="stations">{stations.map((s,index)=><article className="station" key={s.id}><div className="station-top"><small>0{index+1}</small><span className={s.state==="running"?"running":"stopped"}><i/>{s.state==="running"?"EN MARCHE":"À L'ARRÊT"}</span></div><div className="machine"><Box size={26}/></div><h3>{s.name}</h3><div className="readings"><span><Activity size={13}/> Vitesse <b>{s.speed_pct}%</b></span><span><Thermometer size={13}/> Temp. <b>{s.temperature_c}°C</b></span></div></article>)}</section>
      <footer><span>© 2026 NDIAYE AUTONOMOUS FACTORY</span><span>PROTOTYPE 0.1.0 · DONNÉES SIMULÉES · AUCUNE MACHINE RÉELLE CONNECTÉE</span></footer>
    </main>
  </div>;
}
function Metric({label,value,suffix,icon,green,blue}:{label:string;value:string|number|undefined;suffix:string;icon:React.ReactNode;green?:boolean;blue?:boolean}) {
  return <article className="metric"><div className="metric-top"><span>{label}</span><i className={green?"green":blue?"blue":""}>{icon}</i></div><strong>{value ?? "—"}<small>{suffix}</small></strong><p><i/> Mesure simulée</p></article>;
}