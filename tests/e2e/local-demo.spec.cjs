const {test,expect}=require('@playwright/test');

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nL0AAAAASUVORK5CYII=','base64');

async function openExpense(page,evidence,withReceipt=false){
  await page.locator('#addEntry').click();
  await page.locator('#entryDialog [data-kind="expense"]').click();
  await expect(page.locator('#expenseFields')).toBeVisible();
  await page.locator('#entryDate').fill('2026-08-11');
  await page.locator('#expenseCategory').selectOption('ppe');
  await page.locator('#expenseAmount').fill('42.50');
  await page.locator('[name="descriptionExpense"]').fill('Playwright synthetic PPE');
  await page.locator('[name="evidence"]').fill(evidence);
  if(withReceipt)await page.locator('#receiptFile').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:png});
  await page.locator('#entryForm button[type="submit"]').click();
}

test('synthetic demo persists an expense and never loads Supabase',async({page})=>{
  const supabase=[];page.on('request',request=>{if(request.url().toLowerCase().includes('supabase'))supabase.push(request.url());});
  await page.goto('/demo-index.html');
  await expect(page.locator('#heroDeductions')).toBeVisible();
  await expect(page.locator('#kosha-cloud-panel')).toHaveCount(0);
  const evidence=`playwright-local-${Date.now()}`;
  await openExpense(page,evidence);
  await expect(page.locator('#entryDialog')).toBeHidden();
  await page.locator('[data-view="expenses"]').first().click();
  await expect(page.locator('#recordRows')).toContainText(evidence);
  const beforeReload=await page.evaluate(()=>JSON.parse(localStorage.getItem('kosha-mvp-records-v1')||'[]'));
  expect(beforeReload.some(record=>record.evidence===evidence)).toBe(true);
  await page.reload();await page.locator('[data-view="expenses"]').first().click();
  const afterReload=await page.evaluate(()=>JSON.parse(localStorage.getItem('kosha-mvp-records-v1')||'[]'));
  expect(afterReload.some(record=>record.evidence===evidence),JSON.stringify({beforeReload,afterReload})).toBe(true);
  await expect(page.locator('#recordRows')).toContainText(evidence);
  expect(supabase).toEqual([]);
});

test('local mode refuses receipt bytes instead of storing them in the ledger',async({page})=>{
  await page.goto('/demo-index.html');
  const evidence=`playwright-blocked-receipt-${Date.now()}`;
  await openExpense(page,evidence,true);
  await expect(page.locator('#formError')).toContainText('requires a configured KOSHA Cloud account');
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('kosha-mvp-records-v1')||'[]'));
  expect(stored.some(record=>record.evidence===evidence)).toBe(false);
});
