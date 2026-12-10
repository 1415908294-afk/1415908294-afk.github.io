async page=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8767/');await page.waitForSelector('#project option',{state:'attached'});
 const original=await page.evaluate(()=>window.SignalDeskAPI('state'));
 await page.evaluate(async()=>{let s=await (await fetch('demo-data.json')).json();return window.SignalDeskAPI('restore',{snapshot:s})});await page.reload();await page.waitForSelector('#nextActions button');
 if(!await page.locator('#overview').isVisible())throw Error('总览未显示');
 await page.locator('[data-view=products]').click();await page.waitForFunction(()=>document.querySelectorAll('.product-card').length===3);
 await page.locator('.product-card input[type=checkbox]').nth(0).check();await page.locator('.product-card input[type=checkbox]').nth(1).check();await page.locator('#compareProducts').click();if(!await page.locator('#comparison').isVisible())throw Error('比较表未显示');
 await page.locator('.product-card-actions button').first().click();let f=page.locator('#productForm');await f.locator('[name=opportunity]').fill('测试修改：明确导出来源并用任务核对');await f.locator('button.primary').click();await page.waitForSelector('#productDialog',{state:'hidden'});await page.reload();await page.locator('[data-view=products]').click();await page.locator('.product-card-actions button').first().click();if(!(await f.locator('[name=opportunity]').inputValue()).includes('测试修改'))throw Error('档案未保存');await page.locator('#productDialog [data-close]').first().click();
 let dl=page.waitForEvent('download');await page.locator('#exportProducts').click();await (await dl).saveAs('output/signaldesk-v2/v11-product-report.md');
 await page.locator('.product-card-actions button').nth(1).click();await page.waitForFunction(()=>document.querySelectorAll('#rows tr').length===25);
 if(!await page.locator('#rows').innerText().then(t=>t.includes('产品研究记录（不是用户原话）')))throw Error('未引用研究材料');
 await page.evaluate(async()=>{let s=await (await fetch('demo-data.json')).json();return window.SignalDeskAPI('restore',{snapshot:s})});await page.reload();await page.waitForSelector('#nextActions button');await page.setViewportSize({width:1440,height:1080});await page.screenshot({path:'output/signaldesk-v2/v11-overview.png',fullPage:true});await page.locator('[data-view=products]').click();await page.screenshot({path:'output/signaldesk-v2/v11-products.png',fullPage:true});await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/signaldesk-v2/v11-mobile.png',fullPage:true});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('移动端溢出');
 await page.evaluate(s=>window.SignalDeskAPI('restore',{snapshot:s}),original);await page.reload();await page.setViewportSize({width:1440,height:960});if(errors.length)throw Error(errors.join(';'));
 return {passed:['总览任务导航','3份明确标记示例档案','2份档案对照','编辑与刷新保存','研究简报文件下载','档案引用为分析材料','移动端无整体横向溢出','原有快照恢复'],pageErrors:errors};
}
