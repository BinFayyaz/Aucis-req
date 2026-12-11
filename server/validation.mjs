import { z } from 'zod';
import { teams, roles, departments } from '../src/data.js';
const text = (max=300) => z.string().trim().min(1,'This field is required.').max(max);
const optional = z.string().trim().max(1000).default('');
export const applicationSchema=z.object({
 name:text(100),registrationId:text(50).transform(v=>v.toUpperCase()),department:z.enum(departments),program:text(100),semester:z.coerce.number().int().min(1).max(8),section:text(12),email:z.email().max(150).transform(v=>v.toLowerCase()),phone:z.string().trim().regex(/^\+?[\d\s()-]{10,20}$/,'Enter a valid WhatsApp number.'),
 team:z.enum(teams.map(t=>t.id)),secondTeam:z.enum(['',...teams.map(t=>t.id)]).default(''),role:z.enum(roles),skills:text(1000),tools:optional,portfolio:z.union([z.literal(''),z.url().max(500).refine(v=>/^https?:\/\//i.test(v),'Use an https link.')]).default(''),experience:optional,hours:z.enum(['1–3 hours','4–6 hours','7–10 hours','10+ hours']),motivation:text(1500),leadership:optional,conflict:optional,consent:z.literal(true),website:z.literal('').default('')
}).superRefine((v,ctx)=>{
 if(v.secondTeam && v.secondTeam===v.team)ctx.addIssue({code:'custom',path:['secondTeam'],message:'Choose a different second team.'});
 if(v.role!=='Member')for(const key of ['leadership','conflict'])if(!v[key])ctx.addIssue({code:'custom',path:[key],message:'Please answer this leadership question.'});
 if(v.team==='general'&&v.role!=='Member')ctx.addIssue({code:'custom',path:['role'],message:'General membership uses the Member role.'});
});
export const WEEK=7*24*60*60*1000;
export function recruitmentWindow(opensAt, now=Date.now()) {const opens=new Date(opensAt).getTime();if(!Number.isFinite(opens))return {configured:false,open:false};const closes=opens+WEEK;return {configured:true,opensAt:new Date(opens).toISOString(),closesAt:new Date(closes).toISOString(),open:now>=opens&&now<closes};}
