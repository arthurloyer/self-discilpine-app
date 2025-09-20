import React, { useEffect, useMemo, useRef, useState } from "react";

const cls = (...arr) => arr.filter(Boolean).join(" ");
const todayKey = () => new Date().toISOString().slice(0, 10);

function useLocalState(key, initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : (typeof initial === "function" ? initial() : initial);
    } catch {
      return typeof initial === "function" ? initial() : initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }, [key, state]);
  return [state, setState];
}

const Card = ({ className, children }) => (
  <div className={cls("rounded-2xl shadow-md p-4 md:p-6 bg-white", className)}>{children}</div>
);
const H2 = ({ children }) => (
  <h2 className="text-xl md:text-2xl font-semibold tracking-tight mb-3">{children}</h2>
);
const Label = ({ children }) => (
  <label className="text-sm font-medium text-gray-700">{children}</label>
);
const Input = ({ className = "", ...props }) => (
  <input {...props} className={cls("w-full border rounded-xl px-3 py-2 focus:outline-none focus:ring", className)} />
);
const Button = ({ className = "", ...props }) => (
  <button {...props} className={cls("px-3 py-2 rounded-xl border bg-gray-50 hover:bg-gray-100 active:scale-[.98] transition", className)} />
);

const tabs = ["Dashboard","Hydratation","Musculation","Nutrition","Sommeil","Lookmaxing","Notes","Business"];

export default function App() {
  const [tab, setTab] = useLocalState("app.tab", "Dashboard");
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-20 backdrop-blur bg-white/70 border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-2xl bg-black text-white grid place-items-center font-bold">∆</div>
            <div className="font-semibold">Self‑Discipline</div>
          </div>
          <div className="hidden md:flex gap-2">
            {tabs.map(t => (
              <Button key={t} onClick={() => setTab(t)} className={cls(tab===t && "bg-black text-white border-black")}>{t}</Button>
            ))}
          </div>
          <div className="md:hidden">
            <select value={tab} onChange={e=>setTab(e.target.value)} className="border rounded-xl px-3 py-2">
              {tabs.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 grid gap-6">
        {tab === "Dashboard" && <Dashboard />}
        {tab === "Hydratation" && <Hydration />}
        {tab === "Musculation" && <Musculation />}
        {tab === "Nutrition" && <Nutrition />}
        {tab === "Sommeil" && <Sleep />}
        {tab === "Lookmaxing" && <Lookmaxing />}
        {tab === "Notes" && <Notes />}
        {tab === "Business" && <Business />}
      </main>
      <footer className="py-8 text-center text-xs text-gray-500">MVP – hors ligne, données stockées localement.</footer>
    </div>
  );
}

// ---------- Hydration ----------
function Hydration(){
  const [goalMl, setGoalMl] = useLocalState("hydr.goal", 2500);
  const [logsByDay, setLogsByDay] = useLocalState("hydr.logs", {});
  const day = todayKey();
  const ml = logsByDay[day]?.ml ?? 0;
  const pct = Math.min(100, Math.round(ml / goalMl * 100));

  function add(amount){
    setLogsByDay(prev => {
      const next = {...prev};
      const d = next[day] ?? { ml:0 };
      d.ml = Math.max(0, d.ml + amount);
      next[day] = d;
      return next;
    });
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <H2>Hydratation quotidienne</H2>
        <div className="flex items-end gap-4">
          <div className="grow">
            <Label>Objectif (mL)</Label>
            <Input type="number" min={500} step={100} value={goalMl} onChange={e=>setGoalMl(parseInt(e.target.value||0))} />
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-1"><span>{ml} mL</span><span>{pct}%</span></div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-black" style={{width: pct+"%"}} />
              </div>
            </div>
          </div>
          <div className="grid gap-2">
            {[250, 330, 500, 750].map(a => (
              <Button key={a} onClick={()=>add(a)}>{`+${a} mL`}</Button>
            ))}
            <Button className="border-red-500 text-red-600" onClick={()=>add(-250)}>–250 mL</Button>
          </div>
        </div>
      </Card>
      <Card>
        <H2>Historique (7 jours)</H2>
        <SevenDayHydroChart goal={goalMl} logs={logsByDay} />
      </Card>
    </div>
  );
}

function SevenDayHydroChart({ goal, logs }){
  const days = [...Array(7)].map((_,i)=>{
    const d = new Date(); d.setDate(d.getDate()- (6-i));
    const key = d.toISOString().slice(0,10);
    return { key, label: d.toLocaleDateString(undefined,{ weekday:"short"}), ml: logs[key]?.ml ?? 0 };
  });
  return (
    <div className="grid grid-cols-7 gap-2 items-end h-40">
      {days.map(({label,ml},i)=>{
        const pct = Math.min(100, (ml/goal)*100 || 0);
        return (
          <div key={i} className="grid gap-1">
            <div className="w-full bg-gray-200 rounded-md h-28 overflow-hidden">
              <div className="bg-black w-full" style={{height: pct+"%"}} />
            </div>
            <div className="text-center text-xs text-gray-600">{label}</div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Musculation ----------
const weekDays = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];
function Musculation(){
  const [plan, setPlan] = useLocalState("workout.plan", () => ({ }));
  const [newExo, setNewExo] = useState({ name:"", day:"Lun", series:3, reps:10, rest:90 });
  const [timer, setTimer] = useState(0);
  const timerRef = useRef(null);

  function addExercise(){
    if(!newExo.name) return;
    setPlan(prev => {
      const next = {...prev};
      const arr = next[newExo.day] ? [...next[newExo.day]] : [];
      arr.push({...newExo});
      next[newExo.day] = arr;
      return next;
    });
    setNewExo({ name:"", day:newExo.day, series:3, reps:10, rest:90 });
  }

  function startTimer(sec){
    window.clearInterval(timerRef.current);
    setTimer(sec);
    timerRef.current = window.setInterval(()=>{
      setTimer(prev=>{
        if(prev<=1){ window.clearInterval(timerRef.current); return 0; }
        return prev-1;
      });
    },1000);
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <H2>Planification hebdo</H2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label>Exercice</Label>
            <Input value={newExo.name} onChange={e=>setNewExo(v=>({...v,name:e.target.value}))} placeholder="Ex: Développé couché" />
          </div>
          <div className="grid gap-2">
            <Label>Jour</Label>
            <select value={newExo.day} onChange={e=>setNewExo(v=>({...v, day:e.target.value}))} className="border rounded-xl px-3 py-2">
              {weekDays.map(d=> <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="grid gap-2">
            <Label>Séries</Label>
            <Input type="number" value={newExo.series} min={1} onChange={e=>setNewExo(v=>({...v,series:+e.target.value}))} />
          </div>
          <div className="grid gap-2">
            <Label>Répétitions</Label>
            <Input type="number" value={newExo.reps} min={1} onChange={e=>setNewExo(v=>({...v,reps:+e.target.value}))} />
          </div>
          <div className="grid gap-2">
            <Label>Repos (s)</Label>
            <Input type="number" value={newExo.rest} min={10} step={5} onChange={e=>setNewExo(v=>({...v,rest:+e.target.value}))} />
          </div>
          <div className="flex items-end"><Button onClick={addExercise} className="bg-black text-white border-black w-full">Ajouter</Button></div>
        </div>
      </Card>
      <Card>
        <H2>Par jour</H2>
        <div className="grid gap-4">
          {weekDays.map(d => (
            <div key={d} className="border rounded-xl p-3">
              <div className="font-medium mb-2">{d}</div>
              <div className="grid gap-2">
                {(plan[d] ?? []).map((e,i)=> (
                  <div key={i} className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium">{e.name}</div>
                      <div className="text-xs text-gray-600">{e.series}×{e.reps} • Repos {e.rest}s</div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={()=>startTimer(e.rest)}>Timer repos</Button>
                      <Button className="text-red-600 border-red-400" onClick={()=>setPlan(prev=>({ ...prev, [d]: prev[d].filter((_,j)=>j!==i) }))}>Suppr</Button>
                    </div>
                  </div>
                ))}
                {(!plan[d] || plan[d].length===0) && <div className="text-sm text-gray-500">Aucun exo.</div>}
              </div>
            </div>
          ))}
          <div className="text-center text-2xl font-mono">{timer>0 ? formatTime(timer) : "Timer prêt"}</div>
        </div>
      </Card>
    </div>
  );
}

function formatTime(s){
  const m = Math.floor(s/60).toString().padStart(2,"0");
  const r = (s%60).toString().padStart(2,"0");
  return `${m}:${r}`;
}

// ---------- Nutrition ----------
function Nutrition(){
  const [entries, setEntries] = useLocalState("nutr.entries", []);
  const [item, setItem] = useState({ name:"", kcal:0, prot:0, carbs:0, fat:0 });

  function add(){
    if(!item.name) return;
    setEntries(prev=>[...prev, {...item, id: crypto.randomUUID?.() || Math.random().toString(36).slice(2)}]);
    setItem({ name:"", kcal:0, prot:0, carbs:0, fat:0 });
  }
  const totals = useMemo(()=> entries.reduce((a,b)=>({
    kcal:a.kcal+Number(b.kcal||0), prot:a.prot+Number(b.prot||0), carbs:a.carbs+Number(b.carbs||0), fat:a.fat+Number(b.fat||0)
  }),{kcal:0,prot:0,carbs:0,fat:0}),[entries]);

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <H2>Ajouter un aliment / repas</H2>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2"><Input placeholder="Nom (ex: Poulet 150g)" value={item.name} onChange={e=>setItem(v=>({...v,name:e.target.value}))} /></div>
          <Input type="number" placeholder="kcal" value={item.kcal} onChange={e=>setItem(v=>({...v,kcal:+e.target.value}))} />
          <Input type="number" placeholder="Protéines (g)" value={item.prot} onChange={e=>setItem(v=>({...v,prot:+e.target.value}))} />
          <Input type="number" placeholder="Glucides (g)" value={item.carbs} onChange={e=>setItem(v=>({...v,carbs:+e.target.value}))} />
          <Input type="number" placeholder="Lipides (g)" value={item.fat} onChange={e=>setItem(v=>({...v,fat:+e.target.value}))} />
          <div className="md:col-span-2"><Button onClick={add} className="bg-black text-white border-black w-full">Ajouter</Button></div>
        </div>
      </Card>
      <Card>
        <H2>Journal & totaux</H2>
        <div className="flex justify-between text-sm mb-3">
          <div className="grid grid-cols-4 gap-3 text-center">
            <div><div className="font-semibold">{totals.kcal}</div><div>kcal</div></div>
            <div><div className="font-semibold">{totals.prot}g</div><div>prot</div></div>
            <div><div className="font-semibold">{totals.carbs}g</div><div>glucides</div></div>
            <div><div className="font-semibold">{totals.fat}g</div><div>lipides</div></div>
          </div>
          <Button onClick={()=>setEntries([])} className="text-red-600 border-red-400">Réinitialiser</Button>
        </div>
        <div className="grid gap-2 max-h-72 overflow-auto pr-2">
          {entries.map(e=> (
            <div key={e.id} className="grid grid-cols-5 gap-2 text-sm items-center border rounded-xl px-3 py-2">
              <div className="col-span-2 font-medium truncate">{e.name}</div>
              <div>{e.kcal}kcal</div>
              <div>{e.prot}p/{e.carbs}g/{e.fat}l</div>
              <div className="text-right"><Button onClick={()=>setEntries(prev=>prev.filter(x=>x.id!==e.id))}>Suppr</Button></div>
            </div>
          ))}
          {entries.length===0 && <div className="text-sm text-gray-500">Rien pour l’instant.</div>}
        </div>
      </Card>
    </div>
  );
}

// ---------- Sleep ----------
function Sleep(){
  const [wake, setWake] = useLocalState("sleep.wake", "07:30");
  const [targetHours, setTargetHours] = useLocalState("sleep.target", 8);
  const [lastWorkoutSec, setLastWorkoutSec] = useLocalState("sleep.work", 0);

  const extra = Math.min(1, Math.round((lastWorkoutSec/3600)*10)/10); // up to +1h
  const need = targetHours + extra;
  const bedtime = computeBedtime(wake, need);

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <H2>Paramètres</H2>
        <div className="grid gap-3">
          <div>
            <Label>Heure de réveil souhaitée</Label>
            <Input type="time" value={wake} onChange={e=>setWake(e.target.value)} />
          </div>
          <div>
            <Label>Besoin de sommeil (h)</Label>
            <Input type="number" min={4} step={0.5} value={targetHours} onChange={e=>setTargetHours(+e.target.value)} />
          </div>
          <div>
            <Label>Durée entraînement du jour (min)</Label>
            <Input type="number" min={0} step={5} value={Math.round(lastWorkoutSec/60)} onChange={e=>setLastWorkoutSec(+e.target.value*60)} />
          </div>
        </div>
      </Card>
      <Card>
        <H2>Heure de coucher conseillée</H2>
        <div className="text-3xl font-semibold">{bedtime}</div>
        <div className="text-sm text-gray-600 mt-2">Inclut +{extra.toFixed(1)}h pour récupération (max +1h).</div>
        <div className="mt-4 text-sm text-gray-700">Astuce: évite les écrans 60 min avant, chambre fraîche, routine régulière.</div>
      </Card>
    </div>
  );
}

function computeBedtime(wakeHHmm, needHours){
  const [h,m] = wakeHHmm.split(":").map(Number);
  const total = h*60 + m - Math.round(needHours*60);
  const t = ((total % (24*60)) + (24*60)) % (24*60);
  const HH = String(Math.floor(t/60)).padStart(2,"0");
  const MM = String(t%60).padStart(2,"0");
  return `${HH}:${MM}`;
}

// ---------- Lookmaxing ----------
const defaultLookTasks = [
  { id:"chin", name:"Chin tucks 3×15" },
  { id:"neck", name:"Neck curls 3×12" },
  { id:"posture", name:"Étirements posture (10 min)" },
  { id:"skin", name:"Skincare matin/soir" },
  { id:"steps", name:"Marche 8–10k pas" },
];

function Lookmaxing(){
  const [tasks, setTasks] = useLocalState("look.tasks", defaultLookTasks);
  const [done, setDone] = useLocalState("look.done", {}); // by date: { id: true }
  const [streak, setStreak] = useLocalState("look.streak", 0);
  const day = todayKey();

  useEffect(()=>{
    if(!done[day]){
      setDone(prev=>({ ...prev, [day]: {} }));
    }
    const daysBack = 30;
    let s = 0;
    for(let i=0;i<daysBack;i++){
      const d = new Date(); d.setDate(d.getDate()-i);
      const k = d.toISOString().slice(0,10);
      const map = done[k] || {};
      const allDone = tasks.length>0 && tasks.every(t => map[t.id]);
      if(allDone) s++; else break;
    }
    setStreak(s);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks.length, JSON.stringify(done[day]||{})]);

  function toggle(id){
    setDone(prev=>{
      const map = {...(prev[day]||{})};
      map[id] = !map[id];
      return { ...prev, [day]: map };
    });
  }

  function addTask(){
    const name = prompt("Nom de la tâche lookmaxing ?");
    if(!name) return;
    const id = (name.toLowerCase().replace(/[^a-z0-9]+/g,"-") + Math.random().toString(36).slice(2));
    setTasks(prev=>[...prev, { id, name }]);
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <H2>Routine du jour</H2>
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm text-gray-600">{new Date().toLocaleDateString()}</div>
          <div className="text-sm">Série: <span className="font-semibold">{streak}</span> 🔥</div>
        </div>
        <div className="grid gap-2">
          {tasks.map(t => (
            <label key={t.id} className="flex items-center gap-3 border rounded-xl px-3 py-2 cursor-pointer">
              <input type="checkbox" checked={!!(done[day]?.[t.id])} onChange={()=>toggle(t.id)} />
              <span>{t.name}</span>
            </label>
          ))}
          {tasks.length===0 && <div className="text-sm text-gray-500">Aucune tâche pour l’instant.</div>}
          <div className="pt-2"><Button onClick={addTask}>+ Ajouter</Button></div>
        </div>
      </Card>
      <Card>
        <H2>Conseils rapides</H2>
        <ul className="list-disc pl-5 text-sm space-y-2 text-gray-700">
          <li>Reste cohérent: petit ➜ chaque jour ➜ cumule dans le temps.</li>
          <li>Associe tâches à un déclencheur (ex: skincare juste après la douche).</li>
          <li>Verrouillage friction: pose la tenue de sport la veille; coupe distractions.</li>
        </ul>
      </Card>
    </div>
  );
}

// ---------- Notes ----------
function Notes({ compact=false }){
  const defaultCats = ["À faire","À acheter","Idées"];
  const [cats, setCats] = useLocalState("notes.cats", defaultCats);
  const [active, setActive] = useLocalState("notes.active", cats[0]||defaultCats[0]);
  const [itemsByCat, setItemsByCat] = useLocalState("notes.items", {});
  const [newItem, setNewItem] = useState("");

  useEffect(()=>{
    setItemsByCat(prev=>{
      const next = {...prev};
      cats.forEach(c=>{ if(!next[c]) next[c]=[]; });
      return next;
    });
    if(!cats.includes(active)) setActive(cats[0]||defaultCats[0]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(cats)]);

  function addItem(){
    if(!newItem.trim()) return;
    setItemsByCat(prev=>{
      const next = {...prev};
      next[active] = [...(next[active]||[]), { id: crypto.randomUUID?.()||Math.random().toString(36).slice(2), text:newItem.trim(), done:false }];
      return next;
    });
    setNewItem("");
  }
  function toggle(id){
    setItemsByCat(prev=>{ const next={...prev}; next[active]=next[active].map(it=> it.id===id?{...it,done:!it.done}:it); return next; });
  }
  function remove(id){
    setItemsByCat(prev=>{ const next={...prev}; next[active]=next[active].filter(it=>it.id!==id); return next; });
  }
  function addCategory(){
    const name = prompt("Nom de la catégorie ?");
    if(!name) return;
    if(cats.includes(name)) return alert("Existe déjà");
    setCats([...cats, name]);
    setActive(name);
  }

  return (
    <Card className={compact?"" : ""}>
      <H2>Notes</H2>
      <div className={cls("flex items-center gap-2 overflow-x-auto", compact && "-mt-2")}>
        {cats.map(c => (
          <Button key={c} onClick={()=>setActive(c)} className={cls("whitespace-nowrap", active===c && "bg-black text-white border-black")}>
            {c}
          </Button>
        ))}
        <Button onClick={addCategory}>+</Button>
      </div>
      <div className="mt-4 grid gap-2">
        <div className="flex gap-2">
          <Input value={newItem} onChange={e=>setNewItem(e.target.value)} placeholder={`Ajouter à "${active}"...`} />
          <Button onClick={addItem} className="bg-black text-white border-black">Ajouter</Button>
        </div>
        <div className="grid gap-2 max-h-72 overflow-auto pr-2">
          {(itemsByCat[active]||[]).map(it => (
            <label key={it.id} className="flex items-center justify-between border rounded-xl px-3 py-2">
              <span className="flex items-center gap-3">
                <input type="checkbox" checked={it.done} onChange={()=>toggle(it.id)} />
                <span className={cls(it.done && "line-through text-gray-400")}>{it.text}</span>
              </span>
              <Button className="text-red-600 border-red-400" onClick={()=>remove(it.id)}>Suppr</Button>
            </label>
          ))}
          {(itemsByCat[active]||[]).length===0 && <div className="text-sm text-gray-500">Aucun élément.</div>}
        </div>
      </div>
    </Card>
  );
}

// ---------- Dashboard ----------
function Dashboard(){
  const day = todayKey();
  const hydrLogs = JSON.parse(localStorage.getItem("hydr.logs")||"{}");
  const hydrGoal = JSON.parse(localStorage.getItem("hydr.goal")||"2500");
  const ml = hydrLogs[day]?.ml ?? 0; const hydrPct = Math.min(100, Math.round((ml/(+hydrGoal||1))*100));

  const plan = JSON.parse(localStorage.getItem("workout.plan")||"{}");
  const weekMap = {"Lun":1,"Mar":2,"Mer":3,"Jeu":4,"Ven":5,"Sam":6,"Dim":0};
  const d = new Date(); const js = d.getDay();
  const frDay = Object.keys(weekMap).find(k=> (weekMap[k]===js));
  const todayWorkout = (plan?.[frDay]||[]);

  const nutr = JSON.parse(localStorage.getItem("nutr.entries")||"[]");
  const nutrTotals = nutr.reduce((a,b)=>({kcal:a.kcal+Number(b.kcal||0),prot:a.prot+Number(b.prot||0)}),{kcal:0,prot:0});

  const wake = JSON.parse(localStorage.getItem("sleep.wake")||'"07:30"');
  const target = JSON.parse(localStorage.getItem("sleep.target")||"8");
  const workSec = JSON.parse(localStorage.getItem("sleep.work")||"0");
  const extra = Math.min(1, Math.round((workSec/3600)*10)/10);
  const bedtime = computeBedtime(wake, target+extra);

  const tasks = JSON.parse(localStorage.getItem("look.tasks")||"[]");
  const doneMapAll = JSON.parse(localStorage.getItem("look.done")||"{}");
  const doneMap = doneMapAll[day]||{};
  const doneCount = tasks.filter(t=>doneMap[t.id]).length;

  return (
    <div className="grid gap-6">
      <Card>
        <H2>Dashboard</H2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="border rounded-2xl p-4">
            <div className="font-medium mb-1">Hydratation</div>
            <div className="text-sm text-gray-600 mb-2">{ml} / {hydrGoal} mL</div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-black" style={{width: hydrPct+"%"}}/></div>
          </div>
          <div className="border rounded-2xl p-4">
            <div className="font-medium mb-1">Musculation</div>
            <div className="text-sm text-gray-600">{todayWorkout.length>0 ? `${todayWorkout.length} exos aujourd'hui` : "Repos ou non planifié"}</div>
          </div>
          <div className="border rounded-2xl p-4">
            <div className="font-medium mb-1">Nutrition</div>
            <div className="text-sm text-gray-600">{nutrTotals.kcal} kcal • {nutrTotals.prot} g prot</div>
          </div>
          <div className="border rounded-2xl p-4">
            <div className="font-medium mb-1">Sommeil</div>
            <div className="text-sm text-gray-600">Coucher conseillé: <span className="font-medium">{bedtime}</span></div>
          </div>
          <div className="border rounded-2xl p-4 md:col-span-2">
            <div className="font-medium mb-1">Lookmaxing</div>
            <div className="text-sm text-gray-600">{doneCount}/{tasks.length} tâches faites aujourd'hui</div>
          </div>
        </div>
      </Card>
      <Notes compact />
    </div>
  );
}

// ---------- Business ----------
function Business(){
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <H2>Idées & suivis</H2>
        <p className="text-sm text-gray-700">Espace réservé aux KPIs business (MVP). À venir: suivi revenus, tâches hebdo, tableau d’hypothèses, tests de marché.</p>
      </Card>
      <Card>
        <H2>Prochaines étapes</H2>
        <ul className="list-disc pl-5 text-sm space-y-2 text-gray-700">
          <li>Ajout d’un système d’objectifs contrôlables (OKR perso).</li>
          <li>Export/backup de données (JSON) + sync optionnelle.</li>
          <li>Notifications locales (PWA + mobile native plus tard).</li>
        </ul>
      </Card>
    </div>
  );
}
