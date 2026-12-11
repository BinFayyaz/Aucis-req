import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
let connection;
let initializing;
export function db(){
 if(!initializing)initializing=initialize().catch(error=>{initializing=null;connection=null;throw error;});
 return initializing;
}
async function initialize(){
 if(process.env.DATABASE_URL){const {neon}=await import('@neondatabase/serverless');const sql=neon(process.env.DATABASE_URL);connection=(q,p=[])=>sql.query(q,p);}
 else {if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('DATABASE_URL is required.');mkdirSync('.data',{recursive:true});const {DatabaseSync}=await import('node:sqlite');const sqlite=new DatabaseSync('.data/aucis.sqlite');connection=async(q,p=[])=>{const stmt=sqlite.prepare(q.replace(/\$\d+/g,'?'));return /^\s*(SELECT|INSERT.*RETURNING)/is.test(q)?stmt.all(...p):(stmt.run(...p),[]);};}
 await connection('CREATE TABLE IF NOT EXISTS applications (id TEXT PRIMARY KEY, registration_id TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL, payload TEXT NOT NULL)');
 await connection('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
 await connection('CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires BIGINT NOT NULL)');
 return connection;
}
export async function localLaunch(){const sql=await db();const rows=await sql('SELECT value FROM settings WHERE key = $1',['opens_at']);if(rows.length)return rows[0].value;const value=new Date().toISOString();await sql('INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT(key) DO NOTHING',['opens_at',value]);return value;}
export async function saveApplication(payload){const sql=await db();const id=randomUUID();await sql('INSERT INTO applications (id,registration_id,email,created_at,payload) VALUES ($1,$2,$3,$4,$5)',[id,payload.registrationId,payload.email,new Date().toISOString(),JSON.stringify(payload)]);return id;}
export async function applications(){return (await (await db())('SELECT id,created_at,payload FROM applications ORDER BY created_at DESC')).map(r=>({id:r.id,submittedAt:r.created_at,...JSON.parse(r.payload)}));}
export async function rateLimit(key,max,period){const sql=await db();const now=Date.now();await sql('DELETE FROM rate_limits WHERE expires < $1',[now]);const rows=await sql('INSERT INTO rate_limits (key,hits,expires) VALUES ($1,1,$2) ON CONFLICT(key) DO UPDATE SET hits = rate_limits.hits + 1 RETURNING hits',[key,now+period]);return Number(rows[0].hits)<=max;}
