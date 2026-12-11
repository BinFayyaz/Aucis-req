import test from 'node:test';
import assert from 'node:assert/strict';
import {applicationSchema,recruitmentWindow,WEEK} from '../server/validation.mjs';
const sample={name:'Test Student',registrationId:'test-001',department:'Computer Science',program:'CS',semester:3,section:'A',email:'student@example.com',phone:'03001234567',team:'technical',secondTeam:'',role:'Member',skills:'JavaScript',hours:'4–6 hours',motivation:'Learn with peers and contribute to projects.',consent:true,website:''};
test('accepts and normalizes valid applications',()=>{const r=applicationSchema.parse(sample);assert.equal(r.registrationId,'TEST-001');});
test('rejects spoofed program, missing consent and honeypot',()=>{for(const change of [{department:'Business'},{program:''},{consent:false},{website:'spam'}])assert.equal(applicationSchema.safeParse({...sample,...change}).success,false);});
test('leadership requires both role-specific answers',()=>{assert.equal(applicationSchema.safeParse({...sample,role:'Deputy'}).success,false);assert.equal(applicationSchema.safeParse({...sample,role:'Deputy',leadership:'Led a project',conflict:'Listen and mediate'}).success,true);});
test('rejects duplicate team preference and general leadership',()=>{assert.equal(applicationSchema.safeParse({...sample,secondTeam:'technical'}).success,false);assert.equal(applicationSchema.safeParse({...sample,team:'general',role:'Deputy',leadership:'x',conflict:'x'}).success,false);});
test('deadline opens inclusively and closes exclusively after seven days',()=>{const start=Date.parse('2026-09-17T12:00:00+05:00');assert.equal(recruitmentWindow(start,start-1).open,false);assert.equal(recruitmentWindow(start,start).open,true);assert.equal(recruitmentWindow(start,start+WEEK-1).open,true);assert.equal(recruitmentWindow(start,start+WEEK).open,false);assert.equal(recruitmentWindow('invalid').configured,false);});

test('accepts all six programs in the Computer Science department',()=>{for(const program of ['CS','DS','AI','CYS','CYS Forensic','SE'])assert.equal(applicationSchema.safeParse({...sample,program}).success,true);assert.equal(applicationSchema.safeParse({...sample,program:''}).success,false);});
