import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
if(!process.env.ADMIN_PASSWORD){mkdirSync('.data',{recursive:true});const path='.data/local-admin.json';const keys=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{ADMIN_PASSWORD:randomBytes(18).toString('base64url'),SESSION_SECRET:randomBytes(32).toString('hex')};if(!existsSync(path))writeFileSync(path,JSON.stringify(keys));Object.assign(process.env,keys);}
const {app}=await import('./app.mjs');
const {createServer}=await import('vite');
const vite=await createServer({server:{middlewareMode:true},appType:'spa'});app.use(vite.middlewares);app.listen(5173,'127.0.0.1',()=>console.log('AUCIS preview: http://127.0.0.1:5173'));
