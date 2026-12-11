import express from 'express';
import { createHmac, timingSafeEqual, createHash } from 'node:crypto';
import { applicationSchema, recruitmentWindow } from './validation.mjs';
import { applications, saveApplication, localLaunch, rateLimit } from './db.mjs';
import { teams } from '../src/data.js';
export const app=express();
app.disable('x-powered-by');app.use(express.json({limit:'20kb'}));
app.use('/api',(_req,res,next)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');next();});
const production=()=>Boolean(process.env.VERCEL||process.env.NODE_ENV==='production');
const signature=value=>createHmac('sha256',process.env.SESSION_SECRET||'local-only').update(value).digest('hex');
const safeEqual=(a,b)=>{const x=createHash('sha256').update(a).digest();const y=createHash('sha256').update(b).digest();return timingSafeEqual(x,y);};
function authenticated(req){if(!process.env.ADMIN_PASSWORD||!process.env.SESSION_SECRET)return false;const cookie=req.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith('aucis_admin='))?.slice(12);if(!cookie)return false;const [expires,sig]=cookie.split('.');return Number(expires)>Date.now()&&!!sig&&safeEqual(sig,signature(expires));}
function guard(req,res,next){if(!authenticated(req))return res.status(401).json({error:'Please sign in to download applications.'});next();}
function sameOrigin(req,res,next){const origin=req.headers.origin;if(origin){try{if(new URL(origin).host!==req.headers.host)return res.status(403).json({error:'Request origin not allowed.'});}catch{return res.status(403).json({error:'Invalid origin.'});}}next();}
function rateKey(req,type){const ip=process.env.VERCEL?req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress:req.socket.remoteAddress;return createHash('sha256').update(`${type}:${ip}:${process.env.SESSION_SECRET||'local'}`).digest('hex');}
async function config(){const opens=process.env.RECRUITMENT_OPENS_AT||(!production()?await localLaunch():null);return {...recruitmentWindow(opens||'invalid'),vicePresident:process.env.VICE_PRESIDENT_NAME||'Tayyab',ready:(!production()||Boolean(process.env.DATABASE_URL))&&Boolean(opens)};}
app.get('/api/config',async(_req,res)=>res.json(await config()));
app.post('/api/applications',sameOrigin,async(req,res)=>{
 const result=applicationSchema.safeParse(req.body);if(!result.success)return res.status(400).json({error:'Please check your application.',fields:result.error.flatten().fieldErrors});
 const c=await config();if(!c.ready)return res.status(503).json({error:'Applications have not opened yet. Please check back soon.'});if(!c.open)return res.status(403).json({error:'This recruitment drive is not accepting applications right now.'});
 if(!await rateLimit(rateKey(req,'apply'),20,3600000))return res.status(429).json({error:'Too many attempts. Please try again in an hour.'});
 try{const id=await saveApplication(result.data);res.status(201).json({id,whatsapp:'https://chat.whatsapp.com/BqMl9GDl6yo4fnAMBbz559'});}catch(error){if(error.code==='23505'||/UNIQUE constraint/i.test(error.message))return res.status(409).json({error:'An application already exists for this registration ID or email.'});throw error;}
});
app.post('/api/admin/login',sameOrigin,async(req,res)=>{
 if(!process.env.ADMIN_PASSWORD||!process.env.SESSION_SECRET)return res.status(503).json({error:'Administrator access has not been configured.'});
 if(!await rateLimit(rateKey(req,'login'),5,15*60000))return res.status(429).json({error:'Too many sign-in attempts. Try again in 15 minutes.'});
 if(typeof req.body.password!=='string'||!safeEqual(req.body.password,process.env.ADMIN_PASSWORD))return res.status(401).json({error:'Incorrect password.'});
 const expires=String(Date.now()+3600000);res.setHeader('Set-Cookie',`aucis_admin=${expires}.${signature(expires)}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=3600${production()?'; Secure':''}`);res.json({ok:true});
});
app.get('/api/admin/session',guard,(_req,res)=>res.json({ok:true}));
app.post('/api/admin/logout',sameOrigin,(_req,res)=>{res.setHeader('Set-Cookie','aucis_admin=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0');res.json({ok:true});});
const columns={id:'Application ID',submittedAt:'Submitted at (UTC)',name:'Name',registrationId:'Registration ID',department:'Department',program:'Program',semester:'Semester',section:'Section',email:'Email',phone:'WhatsApp',team:'Primary team',secondTeam:'Second preference',role:'Role preference',skills:'Skills',tools:'Tools',portfolio:'Portfolio',experience:'Society experience',hours:'Weekly availability',motivation:'Motivation',leadership:'Leadership experience',conflict:'Conflict management',consent:'Consent'};
function display(row,key){if(key==='department')return row.department||(row.program==='BS Computer Science'?'Computer Science':'');if(key==='program'&&row.program==='BS Computer Science')return 'CS';if(['team','secondTeam'].includes(key))return teams.find(t=>t.id===row[key])?.name||'—';if(key==='consent')return row[key]?'Yes':'No';return String(row[key]??'');}
app.get('/api/admin/export',guard,async(req,res)=>{
 const format=req.query.format;if(!['xlsx','pdf'].includes(format))return res.status(400).json({error:'Choose PDF or Excel.'});const rows=await applications();
 res.setHeader('Content-Disposition',`attachment; filename="AUCIS-applications-${new Date().toISOString().slice(0,10)}.${format}"`);
 if(format==='xlsx'){const {default:ExcelJS}=await import('exceljs');const book=new ExcelJS.Workbook();book.creator='AUCIS';const sheet=book.addWorksheet('Applications',{views:[{state:'frozen',ySplit:1}]});sheet.columns=Object.entries(columns).map(([key,header])=>({key,header,width:['motivation','skills','leadership','conflict'].includes(key)?45:24}));for(const row of rows)sheet.addRow(Object.fromEntries(Object.keys(columns).map(key=>[key,display(row,key)])));sheet.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};sheet.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF0755BE'}};sheet.autoFilter={from:'A1',to:'W1'};sheet.eachRow(row=>{row.alignment={vertical:'top',wrapText:true};});res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');return res.send(Buffer.from(await book.xlsx.writeBuffer()));}
 const {default:PDFDocument}=await import('pdfkit');const pdf=new PDFDocument({size:'A4',margin:45,info:{Title:'AUCIS recruitment applications'}});res.type('application/pdf');pdf.pipe(res);pdf.fontSize(23).fillColor('#0755be').text('AUCIS / Recruitment');pdf.fontSize(10).fillColor('#444444').text(`Air University Computing and Innovation Society\n${rows.length} applications | Exported ${new Date().toISOString().slice(0,10)}`);if(!rows.length)pdf.moveDown().text('No applications received yet.');for(let i=0;i<rows.length;i++){pdf.addPage();pdf.fontSize(19).fillColor('#0755be').text(`${i+1}. ${rows[i].name}`);for(const [key,label]of Object.entries(columns)){pdf.moveDown(.6).fontSize(9).fillColor('#666666').text(label.toUpperCase());pdf.fontSize(11).fillColor('#111111').text(display(rows[i],key)||'—');}}pdf.end();
});
app.use((error,_req,res,_next)=>{console.error('Request failed:',error.code||error.name);res.status(error.status===413?413:500).json({error:error.status===413?'Application is too large.':'Something went wrong. Please try again shortly.'});});
export default app;
