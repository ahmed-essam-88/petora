// Remote SQLite over HTTP (Turso free tier, no card). Same SQL dialect as the local node:sqlite file DB.
// Each call runs a tiny Node child process that does one HTTPS request, so the rest of the app can stay synchronous.
// Used only when TURSO_URL and TURSO_TOKEN are set (the live Vercel demo). Local setups use the file DB.
import { execFileSync } from "node:child_process";

const CHILD = `
let s="";process.stdin.on("data",d=>s+=d).on("end",async()=>{
 try{
  const {stmts}=JSON.parse(s);
  const enc=v=>v===null||v===undefined?{type:"null"}:typeof v==="number"?(Number.isInteger(v)?{type:"integer",value:String(v)}:{type:"float",value:v}):typeof v==="bigint"?{type:"integer",value:String(v)}:typeof v==="boolean"?{type:"integer",value:v?"1":"0"}:{type:"text",value:String(v)};
  const reqs=stmts.map(x=>({type:"execute",stmt:{sql:x.sql,args:(x.args||[]).map(enc)}}));reqs.push({type:"close"});
  const r=await fetch(process.env.TURSO_URL.replace(/^libsql:/,"https:")+"/v2/pipeline",{method:"POST",headers:{authorization:"Bearer "+process.env.TURSO_TOKEN,"content-type":"application/json"},body:JSON.stringify({requests:reqs})});
  const j=await r.json();
  if(!r.ok){process.stdout.write(JSON.stringify({error:JSON.stringify(j).slice(0,300)}));return;}
  const out=[];
  for(const x of j.results){ if(x.type==="error"){process.stdout.write(JSON.stringify({error:x.error.message}));return;} if(x.response&&x.response.type==="execute"){const e=x.response.result;const cols=e.cols.map(c=>c.name);
   out.push({rows:e.rows.map(row=>{const o={};row.forEach((c,i)=>{o[cols[i]]=c.type==="null"?null:c.type==="integer"?Number(c.value):c.type==="float"?c.value:c.value});return o;}),changes:e.affected_row_count,id:e.last_insert_rowid===null||e.last_insert_rowid===undefined?0:Number(e.last_insert_rowid)});}}
  process.stdout.write(JSON.stringify({out}));
 }catch(e){process.stdout.write(JSON.stringify({error:String(e&&e.message||e)}));}
});`;

function call(stmts: { sql: string; args?: any[] }[]) {
  const buf = execFileSync(process.execPath, ["-e", CHILD], { input: JSON.stringify({ stmts }), env: { PATH: process.env.PATH || "", TURSO_URL: process.env.TURSO_URL!, TURSO_TOKEN: process.env.TURSO_TOKEN! } as any, maxBuffer: 64 * 1024 * 1024, timeout: 20000 });
  const r = JSON.parse(buf.toString());
  if (r.error) throw new Error("remote db: " + r.error);
  return r.out as { rows: any[]; changes: number; id: number }[];
}
export const remoteEnabled = () => !!(process.env.TURSO_URL && process.env.TURSO_TOKEN);
export function openRemote() {
  return {
    exec(sql: string) {
      const t = sql.trim().toUpperCase();
      if (/^(BEGIN|COMMIT|ROLLBACK|PRAGMA)/.test(t)) return; // stateless HTTP: no multi-call transactions
      const stmts = sql.replace(/^\s*--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean).map((x) => ({ sql: x }));
      if (stmts.length) call(stmts);
    },
    prepare(sql: string) {
      return {
        all: (...p: any[]) => call([{ sql, args: p }])[0].rows,
        get: (...p: any[]) => call([{ sql, args: p }])[0].rows[0],
        run: (...p: any[]) => { const r = call([{ sql, args: p }])[0]; return { changes: r.changes, lastInsertRowid: r.id }; },
      };
    },
    close() {},
  } as any;
}
