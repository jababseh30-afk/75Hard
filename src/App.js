import { useState, useEffect, useRef, useCallback } from "react";

const STORAGE_KEY = "75hard_v7";
const START_KEY   = "75hard_start_v7";

const TODAY    = () => new Date().toISOString().split("T")[0];
const fmt      = s => `${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor((s%3600)/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const blankDay = () => ({ w1:false,w2:false,water:0,bed:null,wake:null,protein:"",meals:0,readSecs:7200,readDone:false,friendMeal:false,friendPhoto:null,physique:null,notes:"",mood:0,weight:"" });
const load     = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}"); } catch { return {}; } };
const save     = d  => localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
const getStart = () => { let s=localStorage.getItem(START_KEY); if(!s){s=TODAY();localStorage.setItem(START_KEY,s);} return s; };
const dayNum   = s  => Math.min(Math.max(Math.floor((new Date(TODAY()+"T12:00:00")-new Date(s+"T12:00:00"))/86400000)+1,1),75);
const sleepHrs = (b,w) => { if(!b||!w) return null; let bm=new Date(b).getTime(),wm=new Date(w).getTime(); if(wm<=bm)wm+=86400000; return (wm-bm)/3600000; };
const fmtTs    = ts => ts ? new Date(ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}) : "--:--";
const onTime   = (ts,th,tm) => { if(!ts) return null; const d=new Date(ts); return d.getHours()*60+d.getMinutes()<=th*60+tm?"on":"late"; };

// ─── EXACT phrases as requested ────────────────────────────────────────────────
const PHRASES = {
  w1:         "Wait till your mom\nhears about this.",
  w2:         "That much closer to\nfilling out your T-shirt.",
  water:      "Practically a fish.",
  bed:        "Bedtime warrior.",
  wake:       "Your mom would\nbe proud.",
  protein:    "Yum yum yum.",
  meals:      "Fat fuck alert.\n(affectionately)",
  reading:    "You might actually\nbe a Columbia student.",
  friendMeal: "He has friends!",
  physique:   "Progress is slow\nbut rewarding.",
};

// ─── Popup ─────────────────────────────────────────────────────────────────────
function Popup({ taskKey, onDone }) {
  const text = PHRASES[taskKey] || "Task complete.";
  useEffect(() => { const t = setTimeout(onDone, 3400); return () => clearTimeout(t); }, []);
  return (
    <div onClick={onDone} style={{
      position:"fixed", inset:0, zIndex:9999,
      display:"flex", alignItems:"center", justifyContent:"center",
      background:"rgba(28,58,28,0.90)", backdropFilter:"blur(12px)",
      animation:"fadeIn .2s ease", padding:"24px",
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background:"#e8dfc8",
        borderRadius:26, padding:"44px 38px",
        maxWidth:300, width:"100%", textAlign:"center",
        boxShadow:"0 32px 80px rgba(0,0,0,0.35)",
        animation:"popIn .32s cubic-bezier(.34,1.5,.64,1)",
        border:"2px solid #c8b98a",
      }}>
        {/* decorative dash */}
        <div style={{
          width:36, height:3, background:"#4a7a3a",
          borderRadius:2, margin:"0 auto 28px",
        }}/>
        <div style={{
          fontFamily:"'Playfair Display', serif",
          fontSize:24, fontWeight:700,
          color:"#1c3a1c", lineHeight:1.4,
          whiteSpace:"pre-line", marginBottom:30,
          letterSpacing:"-0.01em",
        }}>{text}</div>
        <button onClick={onDone} style={{
          background:"#3a6a2a", color:"#e8dfc8",
          border:"none", borderRadius:50,
          padding:"12px 30px",
          fontFamily:"'DM Sans', sans-serif",
          fontWeight:700, fontSize:13, cursor:"pointer",
          letterSpacing:"0.07em", textTransform:"uppercase",
          boxShadow:"0 4px 18px rgba(50,100,40,0.38)",
        }}>keep going</button>
      </div>
    </div>
  );
}

// ─── Weight Graph ───────────────────────────────────────────────────────────────
function WeightGraph({ allData }) {
  const entries = Object.keys(allData)
    .filter(d => allData[d].weight && !isNaN(parseFloat(allData[d].weight)))
    .sort().slice(-30).map(d => ({ date:d, w:parseFloat(allData[d].weight) }));
  if (entries.length < 2) return (
    <div style={{textAlign:"center",padding:"28px 0",color:"#7a9060",fontFamily:"'DM Sans',sans-serif",fontSize:13}}>
      Log weight on 2+ days to see your trend
    </div>
  );
  const W=520,H=130,P={t:14,b:26,l:44,r:12};
  const vs=entries.map(e=>e.w), mn=Math.min(...vs)-1.5, mx=Math.max(...vs)+1.5;
  const xS=i=>P.l+(i/(entries.length-1))*(W-P.l-P.r);
  const yS=v=>P.t+(1-(v-mn)/(mx-mn))*(H-P.t-P.b);
  const path=entries.map((e,i)=>`${i===0?"M":"L"}${xS(i)},${yS(e.w)}`).join(" ");
  const area=`${path} L${xS(entries.length-1)},${H-P.b} L${xS(0)},${H-P.b}Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:"auto"}}>
      <defs>
        <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6aaa50" stopOpacity="0.35"/>
          <stop offset="100%" stopColor="#6aaa50" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {[mn+1,(mn+mx)/2,mx-1].map((t,i)=>(
        <g key={i}>
          <line x1={P.l} x2={W-P.r} y1={yS(t)} y2={yS(t)} stroke="#4a6a38" strokeWidth="1" strokeDasharray="4 3"/>
          <text x={P.l-5} y={yS(t)+4} textAnchor="end" fontSize="9" fill="#7a9060" fontFamily="DM Sans,sans-serif">{Math.round(t*10)/10}</text>
        </g>
      ))}
      <path d={area} fill="url(#wg)"/>
      <path d={path} fill="none" stroke="#6aaa50" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      {entries.map((e,i)=>(
        <circle key={i} cx={xS(i)} cy={yS(e.w)} r={i===entries.length-1?5:3}
          fill={i===entries.length-1?"#b86030":"#2a4a1a"}
          stroke={i===entries.length-1?"#b86030":"#6aaa50"} strokeWidth="2"/>
      ))}
      {entries.length>0&&<text x={xS(entries.length-1)} y={yS(entries[entries.length-1].w)-10} textAnchor="middle" fontSize="10" fill="#b86030" fontWeight="700" fontFamily="DM Sans,sans-serif">{entries[entries.length-1].w} lbs</text>}
      {[0,Math.floor((entries.length-1)/2),entries.length-1].map(i=>(
        <text key={i} x={xS(i)} y={H-4} textAnchor="middle" fontSize="9" fill="#7a9060" fontFamily="DM Sans,sans-serif">
          {new Date(entries[i].date+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"})}
        </text>
      ))}
    </svg>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [data,    setData]    = useState(load);
  const [start]               = useState(getStart);
  const [date,    setDate]    = useState(TODAY());
  const [view,    setView]    = useState("today");
  const [running, setRunning] = useState(false);
  const [popup,   setPopup]   = useState(null);
  const [lb,      setLb]      = useState(null);
  const timerRef = useRef(null);
  const mealRef  = useRef();
  const physRef  = useRef();

  const isToday = date === TODAY();
  const day  = data[date] || blankDay();
  const dn   = dayNum(start);

  const upd = useCallback((updates, popKey) => {
    setData(prev => {
      const next = { ...prev, [date]: { ...(prev[date]||blankDay()), ...updates } };
      save(next); return next;
    });
    if (popKey) setTimeout(() => setPopup(popKey), 180);
  }, [date]);

  useEffect(() => {
    if (running && day.readSecs > 0 && isToday) {
      timerRef.current = setInterval(() => {
        setData(prev => {
          const d = prev[date]||blankDay();
          const ns = Math.max(0, d.readSecs-1);
          const justDone = ns===0 && !d.readDone;
          const next = { ...prev, [date]: { ...d, readSecs:ns, readDone:ns===0||d.readDone } };
          save(next);
          if (justDone) setTimeout(() => setPopup("reading"), 300);
          return next;
        });
      }, 1000);
    } else { clearInterval(timerRef.current); if (day.readSecs===0) setRunning(false); }
    return () => clearInterval(timerRef.current);
  }, [running, day.readSecs, date, isToday]);

  const photo = (field, file, pk) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = e => { upd({[field]:e.target.result}); if (pk) setTimeout(()=>setPopup(pk),400); };
    r.readAsDataURL(file);
  };

  const sh      = sleepHrs(day.bed, day.wake);
  const bedSt   = onTime(day.bed, 22, 0);
  const wakeSt  = onTime(day.wake, 6, 0);
  const allDates= Object.keys(data).sort((a,b)=>b.localeCompare(a));
  const tasks   = [day.w1,day.w2,day.water>=4,sh&&sh>=8,parseFloat(day.protein)>=150,day.meals>=3,day.readDone,day.friendMeal,!!day.physique];
  const done    = tasks.filter(Boolean).length;
  const we      = Object.keys(data).filter(d=>data[d].weight&&!isNaN(parseFloat(data[d].weight))).sort();
  const curW    = we.length ? parseFloat(data[we[we.length-1]].weight) : null;
  const startW  = we.length ? parseFloat(data[we[0]].weight) : null;
  const delta   = curW&&startW ? +(curW-startW).toFixed(1) : null;
  const MOOD_L  = ["","Rough","Low","Okay","Good","Locked In"];
  const MOOD_NUM= ["","1","2","3","4","5"];

  // colours
  const BG      = "#2e5a28";   // lighter forest green
  const BG_DARK = "#243d1e";   // header / sidebar tones
  const BG_MID  = "#345e2e";   // card-dark background
  const CREAM   = "#e8dfc8";   // warm tan-cream (not white)
  const CREAM2  = "#dfd4b4";   // slightly deeper cream for inputs
  const BORDER  = "#c8b98a";   // tan border
  const TEXT    = "#1c3018";   // dark green-black text
  const MUTED   = "#7a9060";   // muted sage
  const ACCENT  = "#3a6a2a";   // button green
  const ACCENT2 = "#5a9a48";   // lighter accent
  const AMBER   = "#b86030";   // warm amber for errors/late
  const GREEN_T = "#6aaa50";   // progress fill

  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;900&family=DM+Sans:wght@300;400;500;600;700&display=swap');
    * { box-sizing:border-box; margin:0; padding:0; }
    ::-webkit-scrollbar { width:5px; }
    ::-webkit-scrollbar-track { background:${BG_DARK}; }
    ::-webkit-scrollbar-thumb { background:${ACCENT}; border-radius:4px; }

    @keyframes fadeIn  { from{opacity:0} to{opacity:1} }
    @keyframes popIn   { from{transform:scale(.72) translateY(18px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }
    @keyframes slideUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
    @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:.55} }
    @keyframes pop     { 0%{transform:scale(1)} 40%{transform:scale(1.22)} 100%{transform:scale(1)} }

    .su { animation:slideUp .36s ease forwards; }
    .pulsing { animation:pulse 1.4s ease infinite; }

    /* ── cards ── */
    .card {
      background:${CREAM};
      border:1.5px solid ${BORDER};
      border-radius:20px; padding:22px;
      box-shadow:0 2px 12px rgba(0,0,0,.10);
      transition:box-shadow .2s, border-color .2s;
    }
    .card:hover { box-shadow:0 5px 22px rgba(0,0,0,.16); }
    .card.done {
      border-color:${ACCENT2};
      background:#dfecd4;
      box-shadow:0 2px 14px rgba(90,154,72,.18);
    }
    .card-dark {
      background:${BG_MID};
      border:1.5px solid #3e6a30;
      border-radius:20px; padding:22px;
      box-shadow:0 2px 10px rgba(0,0,0,.22);
    }

    /* ── buttons ── */
    .btn-solid {
      background:${ACCENT}; color:${CREAM};
      border:none; border-radius:12px;
      padding:13px 22px;
      font-family:'DM Sans',sans-serif; font-weight:700;
      font-size:13px; cursor:pointer;
      letter-spacing:.05em; text-transform:uppercase;
      transition:all .2s;
      box-shadow:0 3px 14px rgba(50,100,40,.3);
    }
    .btn-solid:hover { background:#4a8a38; transform:translateY(-1px); box-shadow:0 5px 20px rgba(50,100,40,.4); }

    .btn-ghost {
      background:transparent; color:${MUTED};
      border:1.5px solid #4a7a38;
      border-radius:10px; padding:9px 18px;
      font-family:'DM Sans',sans-serif; font-weight:600;
      font-size:12px; cursor:pointer;
      letter-spacing:.05em; text-transform:uppercase;
      transition:all .2s;
    }
    .btn-ghost:hover { border-color:${ACCENT2}; color:${ACCENT2}; }

    /* ── toggles ── */
    .tgl {
      border:1.5px solid #b8c8a0;
      border-radius:12px; padding:13px;
      font-family:'DM Sans',sans-serif; font-weight:700;
      font-size:13px; cursor:pointer;
      text-transform:uppercase; letter-spacing:.05em;
      transition:all .25s;
    }
    .tgl.off { background:#d8ecc8; color:#5a7a48; }
    .tgl.off:hover { border-color:${ACCENT}; color:${ACCENT}; }
    .tgl.on  { background:${ACCENT}; color:${CREAM}; border-color:transparent; box-shadow:0 3px 14px rgba(50,100,40,.35); animation:pop .3s ease; }

    /* ── inputs ── */
    input[type=number], input[type=text], textarea {
      background:${CREAM2}; border:1.5px solid ${BORDER};
      color:${TEXT}; border-radius:10px;
      padding:11px 14px;
      font-family:'DM Sans',sans-serif; font-size:15px;
      width:100%; outline:none; transition:border-color .2s;
    }
    input:focus, textarea:focus {
      border-color:${ACCENT};
      box-shadow:0 0 0 3px rgba(58,106,42,.12);
    }
    textarea { resize:vertical; min-height:88px; line-height:1.65; }

    /* ── pills ── */
    .pill { display:inline-flex; align-items:center; gap:4px; padding:4px 12px; border-radius:100px; font-size:11px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; font-family:'DM Sans',sans-serif; }
    .pill-g { background:#c8eab0; color:#2a5a18; border:1px solid #9acd78; }
    .pill-r { background:#f0ddd4; color:#8a3010; border:1px solid #d8a898; }

    /* ── photo box ── */
    .pbox { border:2px dashed ${BORDER}; border-radius:14px; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all .2s; overflow:hidden; background:${CREAM2}; }
    .pbox:hover { border-color:${ACCENT}; background:#d4e8c0; }
    .pbox img  { width:100%; height:100%; object-fit:cover; }

    /* ── nav ── */
    .ntab { padding:10px 22px; font-size:12px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; border:none; cursor:pointer; background:transparent; color:#78a060; border-bottom:2px solid transparent; transition:all .2s; font-family:'DM Sans',sans-serif; }
    .ntab.on { color:${CREAM}; border-bottom-color:${CREAM}; }

    /* ── progress bar ── */
    .pbar  { background:#3a5e2a; border-radius:100px; height:6px; overflow:hidden; }
    .pfill { height:100%; background:linear-gradient(90deg,${GREEN_T},#a0d870); border-radius:100px; transition:width .6s ease; }

    /* ── mood btn ── */
    .mbtn { border:1.5px solid #b8c8a0; border-radius:12px; padding:12px 8px; cursor:pointer; transition:all .2s; background:#d8ecc8; text-align:center; flex:1; font-family:'DM Sans',sans-serif; }
    .mbtn:hover { border-color:${ACCENT}; transform:translateY(-2px); }
    .mbtn.sel   { border-color:${ACCENT}; background:#c0e0a0; box-shadow:0 3px 12px rgba(50,100,40,.2); }

    /* ── history card ── */
    .hcard { background:${BG_MID}; border:1.5px solid #3e6a30; border-radius:14px; padding:16px; cursor:pointer; transition:all .2s; }
    .hcard:hover { border-color:${GREEN_T}; transform:translateY(-2px); box-shadow:0 6px 20px rgba(0,0,0,.25); }

    /* ── flask ── */
    .flask { cursor:pointer; transition:all .25s; }
    .flask:hover { transform:scale(1.08) translateY(-3px); }

    /* ── lightbox ── */
    .lightbox { position:fixed; inset:0; background:#000c; z-index:1000; display:flex; align-items:center; justify-content:center; cursor:pointer; }
    .lightbox img { max-width:92vw; max-height:92vh; border-radius:14px; }

    /* ── timer ── */
    .timer      { font-family:'Playfair Display',serif; font-size:58px; font-weight:900; color:${ACCENT}; line-height:1; letter-spacing:-.02em; }
    .timer.done { color:${ACCENT2}; }

    /* ── type helpers ── */
    .slbl { font-size:10px; font-weight:700; letter-spacing:.18em; text-transform:uppercase; color:${MUTED}; margin-bottom:10px; font-family:'DM Sans',sans-serif; }
    .ttl  { font-family:'Playfair Display',serif; font-size:18px; font-weight:700; margin-bottom:3px; color:${TEXT}; letter-spacing:-.01em; }
    .sub  { font-size:12px; color:#7a9060; margin-top:2px; font-family:'DM Sans',sans-serif; }
  `;

  // ── shared detail row ──
  const DetailRow = ({label, ok}) => (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 16px",background:BG_DARK,borderRadius:10,border:`1.5px solid #344a28`}}>
      <div style={{fontWeight:600,fontSize:13,textTransform:"uppercase",letterSpacing:".04em",color:"#b8d898",fontFamily:"'DM Sans',sans-serif"}}>{label}</div>
      <span className={`pill ${ok?"pill-g":"pill-r"}`}>{ok?"Yes":"No"}</span>
    </div>
  );

  return (
    <div style={{minHeight:"100vh",background:BG,fontFamily:"'DM Sans',sans-serif",color:CREAM}}>
      <style>{CSS}</style>

      {popup && <Popup taskKey={popup} onDone={()=>setPopup(null)}/>}
      {lb    && <div className="lightbox" onClick={()=>setLb(null)}><img src={lb} alt=""/></div>}

      {/* ══════════════════════ HEADER ══════════════════════ */}
      <div style={{background:BG_DARK,borderBottom:`1px solid #2e5220`,padding:"18px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:100}}>
        <div>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:"0.24em",color:ACCENT2,textTransform:"uppercase",marginBottom:3,fontFamily:"'DM Sans',sans-serif"}}>75 Hard</div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:900,color:CREAM,lineHeight:1,letterSpacing:"-.01em"}}>Challenge Tracker</div>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{fontSize:10,color:MUTED,textTransform:"uppercase",letterSpacing:"0.1em",fontFamily:"'DM Sans',sans-serif"}}>Today</div>
          <div style={{fontSize:15,fontWeight:700,color:ACCENT2,fontFamily:"'Playfair Display',serif"}}>{new Date().toLocaleDateString("en-US",{month:"short",day:"numeric"})}</div>
        </div>
      </div>

      {/* ══════════════════════ NAV ══════════════════════ */}
      <div style={{borderBottom:`1px solid #2e5220`,display:"flex",paddingLeft:16,background:BG_DARK,position:"sticky",top:62,zIndex:99}}>
        {[["today","Today"],["calendar","Calendar"],["weight","Weight"],["history","History"]].map(([v,l])=>(
          <button key={v} className={`ntab${view===v?" on":""}`} onClick={()=>{setView(v);if(v==="today")setDate(TODAY());}}>{l}</button>
        ))}
      </div>

      {/* ══════════════════════ WEIGHT ══════════════════════ */}
      {view==="weight"&&(
        <div style={{maxWidth:660,margin:"0 auto",padding:"24px 16px"}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:18}}>
            {[
              {l:"Current", v:curW?`${curW}`:"—", u:curW?"lbs":"", c:ACCENT2},
              {l:"Starting", v:startW?`${startW}`:"—", u:startW?"lbs":"", c:CREAM},
              {l:"Change",  v:delta!==null?`${delta>0?"+":""}${delta}`:"—", u:delta!==null?"lbs":"", c:delta<0?ACCENT2:delta>0?AMBER:CREAM},
            ].map(({l,v,u,c})=>(
              <div key={l} className="card-dark su" style={{textAlign:"center",padding:"18px 10px"}}>
                <div className="slbl" style={{marginBottom:5,color:MUTED}}>{l}</div>
                <div style={{fontFamily:"'Playfair Display',serif",fontSize:28,fontWeight:900,color:c,lineHeight:1}}>{v}</div>
                {u&&<div style={{fontSize:11,color:MUTED,marginTop:3,fontFamily:"'DM Sans',sans-serif"}}>{u}</div>}
              </div>
            ))}
          </div>
          <div className="card-dark su" style={{marginBottom:18}}>
            <div className="ttl" style={{color:CREAM,marginBottom:16}}>Weight Trend</div>
            <WeightGraph allData={data}/>
          </div>
          <div className="card-dark su">
            <div className="ttl" style={{color:CREAM,marginBottom:3}}>Log Today's Weight</div>
            <div className="sub" style={{color:MUTED,marginBottom:14}}>in lbs</div>
            <div style={{display:"flex",gap:10}}>
              <input type="number" placeholder="185.5" step="0.1" min="50" max="500"
                value={(data[TODAY()]||blankDay()).weight}
                onChange={e=>{const k=TODAY();setData(prev=>{const n={...prev,[k]:{...(prev[k]||blankDay()),weight:e.target.value}};save(n);return n;});}}
                style={{flex:1,background:"#2a4a20",border:`1.5px solid #3e6a30`,color:CREAM}}/>
              <div style={{display:"flex",alignItems:"center",padding:"0 16px",background:"#2a4a20",border:`1.5px solid #3e6a30`,borderRadius:10,fontSize:13,color:MUTED,fontWeight:700}}>lbs</div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ CALENDAR ══════════════════════ */}
      {view==="calendar"&&(()=>{
        const isComplete = d => {
          const dy = data[d]||blankDay();
          const sh2 = sleepHrs(dy.bed,dy.wake);
          return [dy.w1,dy.w2,dy.water>=4,sh2&&sh2>=8,parseFloat(dy.protein)>=150,dy.meals>=3,dy.readDone,dy.friendMeal,!!dy.physique].every(Boolean);
        };
        const [calMonth, setCalMonth] = useState(() => {
          const n = new Date(); return { year:n.getFullYear(), month:n.getMonth() };
        });
        const { year, month } = calMonth;
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month+1, 0).getDate();
        const monthName = new Date(year, month, 1).toLocaleDateString("en-US",{month:"long",year:"numeric"});
        const cells = [];
        for (let i=0;i<firstDay;i++) cells.push(null);
        for (let d=1;d<=daysInMonth;d++) cells.push(d);
        const toKey = d => `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
        const todayD = new Date(); const isToday2 = d => d===todayD.getDate()&&month===todayD.getMonth()&&year===todayD.getFullYear();
        // count completed days overall
        const totalDone = Object.keys(data).filter(k=>isComplete(k)).length;
        return (
          <div style={{maxWidth:660,margin:"0 auto",padding:"24px 16px"}}>
            {/* streak summary */}
            <div className="card-dark su" style={{marginBottom:16,padding:"18px 22px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div className="slbl" style={{color:MUTED,marginBottom:4}}>Perfect Days</div>
                <div style={{fontFamily:"'Playfair Display',serif",fontSize:42,fontWeight:900,color:ACCENT2,lineHeight:1}}>{totalDone}</div>
                <div style={{fontSize:12,color:MUTED,marginTop:4,fontFamily:"'DM Sans',sans-serif"}}>of {dn} days so far</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div className="slbl" style={{color:MUTED,marginBottom:4}}>Remaining</div>
                <div style={{fontFamily:"'Playfair Display',serif",fontSize:42,fontWeight:900,color:AMBER,lineHeight:1}}>{75-totalDone}</div>
                <div style={{fontSize:12,color:MUTED,marginTop:4,fontFamily:"'DM Sans',sans-serif"}}>perfect days needed</div>
              </div>
            </div>

            {/* calendar */}
            <div className="card su">
              {/* month nav */}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
                <button className="btn-ghost" style={{padding:"8px 14px"}}
                  onClick={()=>setCalMonth(p=>{ const d=new Date(p.year,p.month-1,1); return {year:d.getFullYear(),month:d.getMonth()}; })}>
                  ←
                </button>
                <div style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:18,color:TEXT}}>{monthName}</div>
                <button className="btn-ghost" style={{padding:"8px 14px"}}
                  onClick={()=>setCalMonth(p=>{ const d=new Date(p.year,p.month+1,1); return {year:d.getFullYear(),month:d.getMonth()}; })}>
                  →
                </button>
              </div>

              {/* day headers */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4,marginBottom:6}}>
                {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=>(
                  <div key={d} style={{textAlign:"center",fontSize:10,fontWeight:700,letterSpacing:".1em",color:MUTED,fontFamily:"'DM Sans',sans-serif",paddingBottom:4}}>{d}</div>
                ))}
              </div>

              {/* day cells */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4}}>
                {cells.map((d,i)=>{
                  if (!d) return <div key={`e${i}`}/>;
                  const key = toKey(d);
                  const complete = data[key] && isComplete(key);
                  const hasData = !!data[key];
                  const today = isToday2(d);
                  const future = new Date(year,month,d) > new Date();
                  return (
                    <div key={key} onClick={()=>{ if(!future){ setDate(key); setView("detail"); } }}
                      style={{
                        aspectRatio:"1", borderRadius:10,
                        display:"flex", flexDirection:"column",
                        alignItems:"center", justifyContent:"center",
                        position:"relative", cursor:future?"default":"pointer",
                        background: complete ? "#c8eab0" : today ? "#d8ecc8" : hasData ? "#eef6e8" : "transparent",
                        border: today ? `2px solid ${ACCENT}` : complete ? `2px solid #9acd78` : "2px solid transparent",
                        transition:"all .15s",
                        opacity: future ? 0.35 : 1,
                      }}>
                      <div style={{
                        fontSize:13, fontWeight:today?700:500,
                        color: complete ? "#2a5a18" : today ? ACCENT : TEXT,
                        fontFamily:"'DM Sans',sans-serif",
                        lineHeight:1,
                      }}>{d}</div>
                      {complete && (
                        <div style={{
                          fontSize:14, lineHeight:1, marginTop:2,
                          color:"#c0392b", fontWeight:900,
                        }}>✓</div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* legend */}
              <div style={{display:"flex",gap:16,marginTop:18,flexWrap:"wrap"}}>
                {[
                  {color:"#c8eab0",border:"#9acd78",label:"All 9 done"},
                  {color:"#d8ecc8",border:ACCENT,label:"Today"},
                  {color:"#eef6e8",border:"transparent",label:"Partial"},
                ].map(({color,border,label})=>(
                  <div key={label} style={{display:"flex",alignItems:"center",gap:6}}>
                    <div style={{width:14,height:14,borderRadius:4,background:color,border:`1.5px solid ${border}`}}/>
                    <div style={{fontSize:11,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ══════════════════════ HISTORY ══════════════════════ */}
      {view==="history"&&(
        <div style={{maxWidth:660,margin:"0 auto",padding:"24px 16px"}}>
          <div className="slbl" style={{color:MUTED}}>Past Days</div>
          {allDates.length===0&&<div style={{color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>No history yet — start today.</div>}
          <div style={{display:"grid",gap:10}}>
            {allDates.map(d=>{
              const dy=data[d]||blankDay();
              const cnt=[dy.w1,dy.w2,dy.water>=4,(()=>{const s=sleepHrs(dy.bed,dy.wake);return s&&s>=8;})(),parseFloat(dy.protein)>=150,dy.meals>=3,dy.readDone,dy.friendMeal,!!dy.physique].filter(Boolean).length;
              return(
                <div key={d} className="hcard su" onClick={()=>{setDate(d);setView("detail");}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:7,flexWrap:"wrap"}}>
                        <div style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:14,color:CREAM}}>
                          {new Date(d+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"long",day:"numeric"})}
                        </div>
                        {dy.mood>0&&<span style={{fontSize:12,color:MUTED,fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>{MOOD_L[dy.mood]}</span>}
                        {dy.weight&&<span style={{fontSize:11,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>{dy.weight} lbs</span>}
                      </div>
                      <div className="pbar" style={{width:"min(180px,100%)"}}><div className="pfill" style={{width:`${(cnt/9)*100}%`}}/></div>
                      <div style={{fontSize:11,color:MUTED,marginTop:4,fontFamily:"'DM Sans',sans-serif"}}>{cnt}/9 tasks</div>
                    </div>
                    <div style={{display:"flex",gap:8,marginLeft:12}}>
                      {dy.physique&&<img src={dy.physique} alt="" style={{width:48,height:48,borderRadius:8,objectFit:"cover",border:`1.5px solid #3e6a30`}} onClick={e=>{e.stopPropagation();setLb(dy.physique);}}/>}
                      {dy.friendPhoto&&<img src={dy.friendPhoto} alt="" style={{width:48,height:48,borderRadius:8,objectFit:"cover",border:`1.5px solid #3e6a30`}} onClick={e=>{e.stopPropagation();setLb(dy.friendPhoto);}}/>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════ DETAIL ══════════════════════ */}
      {view==="detail"&&(()=>{
        const dy=data[date]||blankDay();
        const sh2=sleepHrs(dy.bed,dy.wake);
        const cnt=[dy.w1,dy.w2,dy.water>=4,sh2&&sh2>=8,parseFloat(dy.protein)>=150,dy.meals>=3,dy.readDone,dy.friendMeal,!!dy.physique].filter(Boolean).length;
        return(
          <div style={{maxWidth:660,margin:"0 auto",padding:"24px 16px"}}>
            <button className="btn-ghost" onClick={()=>setView("history")} style={{marginBottom:18}}>Back</button>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:900,marginBottom:4,color:CREAM}}>
              {new Date(date+"T12:00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}
            </div>
            {(dy.mood>0||dy.weight)&&(
              <div style={{display:"flex",gap:16,marginBottom:12,flexWrap:"wrap"}}>
                {dy.mood>0&&<div style={{fontSize:13,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>Mood: <strong style={{color:CREAM}}>{MOOD_L[dy.mood]}</strong></div>}
                {dy.weight&&<div style={{fontSize:13,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>Weight: <strong style={{color:AMBER}}>{dy.weight} lbs</strong></div>}
              </div>
            )}
            <div style={{marginBottom:16}}>
              <div className="pbar"><div className="pfill" style={{width:`${(cnt/9)*100}%`}}/></div>
              <div style={{fontSize:11,color:MUTED,marginTop:4,fontFamily:"'DM Sans',sans-serif"}}>{cnt}/9 tasks</div>
            </div>
            <div style={{display:"grid",gap:8,marginBottom:16}}>
              {[
                ["Workout 1",dy.w1],["Workout 2",dy.w2],
                [`Water — ${dy.water*32}/128oz`,dy.water>=4],
                [`Sleep — ${sh2?sh2.toFixed(1)+" hrs":"not logged"}`,sh2&&sh2>=8],
                [`Protein — ${dy.protein||0}g`,parseFloat(dy.protein)>=150],
                [`Meals — ${dy.meals}`,dy.meals>=3],
                ["2hr Reading",dy.readDone],["Meal w/ Friend",dy.friendMeal],
                ["Physique Photo",!!dy.physique],
              ].map(([l,ok])=><DetailRow key={l} label={l} ok={ok}/>)}
            </div>
            {(dy.physique||dy.friendPhoto)&&(
              <div style={{marginBottom:16}}>
                <div className="slbl" style={{color:MUTED}}>Photos</div>
                <div style={{display:"flex",gap:12}}>
                  {dy.physique&&<div style={{flex:1}}><div style={{fontSize:11,color:MUTED,marginBottom:6,fontFamily:"'DM Sans',sans-serif"}}>Physique</div><img src={dy.physique} alt="" style={{width:"100%",borderRadius:10,cursor:"pointer",objectFit:"cover",maxHeight:240}} onClick={()=>setLb(dy.physique)}/></div>}
                  {dy.friendPhoto&&<div style={{flex:1}}><div style={{fontSize:11,color:MUTED,marginBottom:6,fontFamily:"'DM Sans',sans-serif"}}>Meal</div><img src={dy.friendPhoto} alt="" style={{width:"100%",borderRadius:10,cursor:"pointer",objectFit:"cover",maxHeight:240}} onClick={()=>setLb(dy.friendPhoto)}/></div>}
                </div>
              </div>
            )}
            {dy.notes&&(
              <div style={{background:BG_DARK,border:`1.5px solid #2e5220`,borderRadius:12,padding:16}}>
                <div className="slbl" style={{color:MUTED,marginBottom:8}}>Notes</div>
                <div style={{fontSize:14,lineHeight:1.7,color:"#a8c898",whiteSpace:"pre-wrap",fontFamily:"'DM Sans',sans-serif"}}>{dy.notes}</div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ══════════════════════ TODAY ══════════════════════ */}
      {view==="today"&&(
        <div style={{maxWidth:660,margin:"0 auto",padding:"24px 16px"}}>

          {/* STREAK BANNER */}
          <div className="su" style={{
            background:CREAM, borderRadius:22,
            padding:"22px 28px", marginBottom:16,
            display:"flex", alignItems:"center", justifyContent:"space-between",
            boxShadow:"0 4px 24px rgba(0,0,0,.14)",
            border:`1.5px solid ${BORDER}`,
          }}>
            <div>
              <div style={{fontSize:10,fontWeight:700,letterSpacing:"0.22em",color:MUTED,textTransform:"uppercase",marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>Day</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:54,fontWeight:900,lineHeight:1,color:TEXT,letterSpacing:"-.02em"}}>
                {dn}<span style={{fontSize:22,color:"#a0a888",fontFamily:"'DM Sans',sans-serif",fontWeight:400}}>/75</span>
              </div>
              <div style={{fontSize:12,color:MUTED,marginTop:5,fontFamily:"'DM Sans',sans-serif"}}>{75-dn} days remaining</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10}}>
              <svg width="72" height="72" viewBox="0 0 72 72">
                <circle cx="36" cy="36" r="30" fill="none" stroke={BORDER} strokeWidth="6"/>
                <circle cx="36" cy="36" r="30" fill="none" stroke={ACCENT} strokeWidth="6"
                  strokeDasharray={`${(dn/75)*188.5} 188.5`}
                  strokeLinecap="round" transform="rotate(-90 36 36)"/>
                <text x="36" y="41" textAnchor="middle" fontSize="13" fontWeight="700" fill={ACCENT} fontFamily="DM Sans,sans-serif">{Math.round((dn/75)*100)}%</text>
              </svg>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:done===9?ACCENT2:AMBER}}/>
                <div style={{fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:20,color:done===9?ACCENT:AMBER}}>
                  {done}<span style={{fontSize:13,color:MUTED,fontFamily:"'DM Sans',sans-serif",fontWeight:400}}>/9</span>
                </div>
              </div>
            </div>
          </div>

          {/* PROGRESS BAR */}
          <div className="card su" style={{marginBottom:16,padding:"16px 22px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>Today's Progress</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:22,color:done===9?ACCENT:AMBER}}>{done}/9</div>
            </div>
            <div className="pbar" style={{height:8}}>
              <div className="pfill" style={{width:`${(done/9)*100}%`,height:"100%",background:done===9?`linear-gradient(90deg,${ACCENT},${GREEN_T})`:`linear-gradient(90deg,${AMBER},#d89050)`}}/>
            </div>
            {done===9&&(
              <div style={{marginTop:12,textAlign:"center",fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:17,color:ACCENT}}>All 9 done. Get some rest.</div>
            )}
          </div>

          <div style={{display:"grid",gap:14}}>

            {/* ── MOOD ── */}
            <div className={`card su${day.mood>0?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
                <div><div className="ttl">Mood & Energy</div><div className="sub">be honest with yourself</div></div>
                {day.mood>0&&<span className="pill pill-g">{MOOD_L[day.mood]}</span>}
              </div>
              <div style={{display:"flex",gap:8}}>
                {[1,2,3,4,5].map(n=>(
                  <button key={n} className={`mbtn${day.mood===n?" sel":""}`} onClick={()=>upd({mood:day.mood===n?0:n})}>
                    <div style={{fontSize:20,fontFamily:"'Playfair Display',serif",fontWeight:700,color:TEXT}}>{MOOD_NUM[n]}</div>
                    <div style={{fontSize:10,marginTop:5,color:MUTED,fontWeight:600,fontFamily:"'DM Sans',sans-serif"}}>{MOOD_L[n]}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* ── WORKOUTS ── */}
            <div className={`card su${day.w1&&day.w2?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div><div className="ttl">Workouts</div><div className="sub">two a day, every day</div></div>
                {day.w1&&day.w2&&<span className="pill pill-g">Done</span>}
              </div>
              <div style={{display:"flex",gap:10,marginTop:14}}>
                {[[1,"w1"],[2,"w2"]].map(([n,k])=>(
                  <button key={k} className={`tgl${day[k]?" on":" off"}`} style={{flex:1}}
                    onClick={()=>{ if(!day[k]) upd({[k]:true},k); else upd({[k]:false}); }}>
                    {day[k]?"+ ":""}Workout {n}
                  </button>
                ))}
              </div>
            </div>

            {/* ── WATER ── */}
            <div className={`card su${day.water>=4?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div><div className="ttl">Water — 128 oz</div><div className="sub">4 flasks · 32oz each</div></div>
                {day.water>=4&&<span className="pill pill-g">Done</span>}
              </div>
              <div style={{display:"flex",gap:10,marginTop:14}}>
                {[1,2,3,4].map(i=>(
                  <div key={i} className="flask" style={{flex:1,textAlign:"center"}}
                    onClick={()=>{ const nw=day.water===i?i-1:i; upd({water:nw},nw===4?"water":null); }}>
                    <div style={{height:66,borderRadius:14,transition:"all .3s",
                      background:i<=day.water?`linear-gradient(180deg,${ACCENT},${ACCENT2})`:"#d8ecc8",
                      border:`2px solid ${i<=day.water?ACCENT:"#b8c8a0"}`,
                      display:"flex",alignItems:"center",justifyContent:"center",
                      fontFamily:"'DM Sans',sans-serif",fontSize:13,fontWeight:700,
                      color:i<=day.water?CREAM:MUTED,
                      boxShadow:i<=day.water?"0 4px 16px rgba(58,106,42,.3)":"none",
                    }}>{i<=day.water?"✓":i}</div>
                    <div style={{fontSize:10,color:MUTED,marginTop:5,fontFamily:"'DM Sans',sans-serif"}}>{i*32}oz</div>
                  </div>
                ))}
              </div>
              <button className="btn-ghost" style={{marginTop:10,width:"100%",fontSize:11}} onClick={()=>upd({water:0})}>Reset</button>
            </div>

            {/* ── SLEEP ── */}
            <div className={`card su${sh&&sh>=8?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div><div className="ttl">Sleep — 8 Hours</div><div className="sub">bed 10pm · rise 6am</div></div>
                {sh&&sh>=8&&<span className="pill pill-g">Done</span>}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginTop:14}}>
                {[
                  ["Bedtime", day.bed, bedSt, "Going to Bed", "bed", "bed"],
                  ["Wake Up", day.wake, wakeSt, "I'm Awake",   "wake","wake"],
                ].map(([lbl,val,st,btnL,field,pk])=>(
                  <div key={field}>
                    <div style={{fontSize:10,color:MUTED,textTransform:"uppercase",letterSpacing:".12em",marginBottom:6,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}>{lbl}</div>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:22,color:val?(st==="on"?ACCENT:AMBER):"#b8c8a0"}}>{fmtTs(val)}</div>
                      {val&&<span className={`pill ${st==="on"?"pill-g":"pill-r"}`}>{st==="on"?"On time":"Late"}</span>}
                    </div>
                    <button className="btn-solid" style={{width:"100%",padding:"11px"}}
                      onClick={()=>{ const wasNull=!day[field]; upd({[field]:new Date().toISOString()},wasNull?pk:null); }}>
                      {btnL}
                    </button>
                  </div>
                ))}
              </div>
              {sh&&(
                <div style={{marginTop:12,padding:"12px 16px",background:"#d8ecc8",borderRadius:10,border:`1.5px solid #b8c8a0`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontSize:13,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>Total Sleep</div>
                  <div style={{fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:24,color:sh>=8?ACCENT:AMBER}}>{sh.toFixed(1)} hrs</div>
                </div>
              )}
            </div>

            {/* ── NUTRITION ── */}
            <div className={`card su${parseFloat(day.protein)>=150&&day.meals>=3?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div><div className="ttl">Nutrition</div><div className="sub">150g protein · 3+ meals</div></div>
                {parseFloat(day.protein)>=150&&day.meals>=3&&<span className="pill pill-g">Done</span>}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginTop:14}}>
                <div>
                  <div style={{fontSize:10,color:MUTED,textTransform:"uppercase",letterSpacing:".12em",marginBottom:6,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}>Protein (g)</div>
                  <input type="number" placeholder="0" value={day.protein}
                    onChange={e=>{ const v=e.target.value,pv=parseFloat(day.protein)||0,nv=parseFloat(v)||0; upd({protein:v},nv>=150&&pv<150?"protein":null); }}
                    min="0" max="500"/>
                  <div style={{marginTop:7}}>
                    <div className="pbar"><div className="pfill" style={{width:`${Math.min(100,(parseFloat(day.protein)||0)/150*100)}%`,background:parseFloat(day.protein)>=150?`linear-gradient(90deg,${ACCENT},${GREEN_T})`:undefined}}/></div>
                    <div style={{fontSize:11,color:MUTED,marginTop:3,fontFamily:"'DM Sans',sans-serif"}}>{day.protein||0}/150g</div>
                  </div>
                </div>
                <div>
                  <div style={{fontSize:10,color:MUTED,textTransform:"uppercase",letterSpacing:".12em",marginBottom:6,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}>Meals</div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <button className="btn-ghost" style={{padding:"10px 16px",fontSize:18}} onClick={()=>upd({meals:Math.max(0,day.meals-1)})}>−</button>
                    <div style={{flex:1,textAlign:"center",fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:36,color:day.meals>=3?ACCENT:TEXT}}>{day.meals}</div>
                    <button className="btn-solid" style={{padding:"10px 16px",fontSize:18}}
                      onClick={()=>{ const nm=day.meals+1; upd({meals:nm},nm===3&&day.meals<3?"meals":null); }}>+</button>
                  </div>
                  <div style={{fontSize:11,color:MUTED,marginTop:5,textAlign:"center",fontFamily:"'DM Sans',sans-serif"}}>min. 3</div>
                </div>
              </div>
            </div>

            {/* ── READING TIMER ── */}
            <div className={`card su${day.readDone?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div><div className="ttl">Homework Reading</div><div className="sub">2 hours, no skipping</div></div>
                {day.readDone&&<span className="pill pill-g">Done</span>}
              </div>
              <div style={{textAlign:"center",padding:"22px 0 14px"}}>
                <div className={`timer${day.readDone?" done":""}${running?" pulsing":""}`}>
                  {day.readDone?"Done!":fmt(day.readSecs)}
                </div>
                {!day.readDone&&(
                  <div style={{marginTop:18,display:"flex",gap:10,justifyContent:"center"}}>
                    <button className="btn-solid" style={{padding:"13px 32px"}} onClick={()=>setRunning(!running)}>
                      {running?"Pause":"Start"}
                    </button>
                    <button className="btn-ghost" onClick={()=>{setRunning(false);upd({readSecs:7200});}}>Reset</button>
                  </div>
                )}
              </div>
            </div>

            {/* ── FRIEND MEAL ── */}
            <div className={`card su${day.friendMeal?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
                <div><div className="ttl">Meal with a Friend</div><div className="sub">eat with someone, snap a pic</div></div>
                {day.friendMeal&&<span className="pill pill-g">Done</span>}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <button className={`tgl${day.friendMeal?" on":" off"}`} style={{minHeight:80}}
                  onClick={()=>upd({friendMeal:!day.friendMeal},!day.friendMeal?"friendMeal":null)}>
                  {day.friendMeal?"+ Done":"Mark Complete"}
                </button>
                <div className="pbox" style={{aspectRatio:"1"}} onClick={()=>mealRef.current.click()}>
                  {day.friendPhoto
                    ?<img src={day.friendPhoto} alt="" onClick={e=>{e.stopPropagation();setLb(day.friendPhoto);}}/>
                    :<div style={{textAlign:"center",color:MUTED}}><div style={{fontSize:28,fontFamily:"'DM Sans',sans-serif",fontWeight:300,color:"#b8c8a0"}}>+</div><div style={{fontSize:11,marginTop:6,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>Add Photo</div></div>}
                </div>
              </div>
              <input type="file" ref={mealRef} accept="image/*" style={{display:"none"}} onChange={e=>photo("friendPhoto",e.target.files[0])}/>
            </div>

            {/* ── PHYSIQUE ── */}
            <div className={`card su${day.physique?" done":""}`}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
                <div><div className="ttl">Physique Photo</div><div className="sub">daily progress picture</div></div>
                {day.physique&&<span className="pill pill-g">Done</span>}
              </div>
              <div className="pbox" style={{minHeight:150,aspectRatio:"unset"}} onClick={()=>physRef.current.click()}>
                {day.physique
                  ?<img src={day.physique} alt="" style={{width:"100%",height:190,objectFit:"cover"}} onClick={e=>{e.stopPropagation();setLb(day.physique);}}/>
                  :<div style={{textAlign:"center",color:MUTED,padding:"24px 0"}}>
                    <div style={{fontSize:34,fontWeight:300,color:"#b8c8a0",fontFamily:"'DM Sans',sans-serif"}}>+</div>
                    <div style={{fontSize:13,marginTop:10,color:MUTED,fontFamily:"'DM Sans',sans-serif"}}>Tap to upload</div>
                  </div>}
              </div>
              <input type="file" ref={physRef} accept="image/*" style={{display:"none"}} onChange={e=>photo("physique",e.target.files[0],"physique")}/>
            </div>

            {/* ── NOTES ── */}
            <div className="card su" style={{borderColor:day.notes?ACCENT2:undefined}}>
              <div className="ttl" style={{marginBottom:3}}>Daily Notes</div>
              <div className="sub" style={{marginBottom:12}}>wins, L's, or whatever</div>
              <textarea placeholder="how'd today actually go?" value={day.notes} onChange={e=>upd({notes:e.target.value})}/>
            </div>

          </div>
          <div style={{height:36}}/>
        </div>
      )}
    </div>
  );
}
