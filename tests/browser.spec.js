import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
test('recruitment flow, private exports, hold interaction and responsive themes',async({page,request})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:5173');
 await expect(page.getByRole('heading',{name:'Find your people. Build what’s next.'})).toBeVisible();
 await expect(page.locator('#deadline-label')).toContainText('Applications close');
 await page.screenshot({path:'.preview/desktop.png',fullPage:true});
 expect((await request.get('http://127.0.0.1:5173/api/admin/export?format=xlsx')).status()).toBe(401);
 await page.getByRole('button',{name:'Apply for Technical',exact:true}).click();
 await page.locator('[name=name]').fill('AUCIS Test Applicant');await page.locator('[name=registrationId]').fill('QA-'+Date.now());await page.locator('[name=department]')
  .selectOption('Electrical and Avionics Engineering');

await page.locator('[name=program]')
  .fill('BS Electrical Engineering');await page.locator('[name=semester]').selectOption('3');await page.locator('[name=section]').fill('A');await page.locator('[name=phone]').fill('03001234567');await page.locator('[name=email]').fill(`qa-${Date.now()}@example.com`);
 await page.getByRole('button',{name:'Continue',exact:true}).click();await page.locator('[name=skills]').fill('Coding and research');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.locator('[name=hours]').selectOption('4–6 hours');await page.locator('[name=motivation]').fill('Test application for automated verification.');await page.locator('[name=consent]').check();await page.getByRole('button',{name:'Submit application'}).click();
 await expect(page.getByRole('heading',{name:'You’ve taken the first step.'})).toBeVisible();await expect(page.getByRole('link',{name:'Join the AUCIS WhatsApp group'})).toHaveAttribute('href','https://chat.whatsapp.com/BqMl9GDl6yo4fnAMBbz559');
 const trigger=page.locator('#admin-trigger');await trigger.scrollIntoViewIfNeeded();await trigger.hover();await page.mouse.down();await page.waitForTimeout(700);await page.mouse.up();await expect(page.locator('#admin-dialog')).not.toBeVisible();await trigger.focus();await page.keyboard.down('Enter');await page.waitForTimeout(3100);await page.keyboard.up('Enter');await expect(page.locator('#admin-dialog')).toBeVisible();
 const keys=JSON.parse(readFileSync('.data/local-admin.json','utf8'));await page.locator('[name=password]').fill(keys.ADMIN_PASSWORD);await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('button',{name:'Download Excel'})).toBeVisible();
 for(const format of ['Excel','PDF']){const pending=page.waitForEvent('download');await page.getByRole('button',{name:`Download ${format}`}).click();const download=await pending;expect(await download.failure()).toBeNull();await download.saveAs(`.preview/export.${format==='Excel'?'xlsx':'pdf'}`);}
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Switch color theme'}).click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'.preview/dark.png',fullPage:true});
 await page.getByRole('button',{name:'Switch color theme'}).click();await page.setViewportSize({width:390,height:844});await page.reload();await expect(page.locator('#deadline-label')).toContainText('Applications close');await page.screenshot({path:'.preview/mobile.png',fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
 const db=new DatabaseSync('.data/aucis.sqlite');db.prepare("DELETE FROM applications WHERE payload LIKE '%AUCIS Test Applicant%'").run();db.close();
});
