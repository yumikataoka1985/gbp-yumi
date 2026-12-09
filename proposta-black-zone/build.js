const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const root = __dirname;
const tpl = fs.readFileSync(path.join(root,'src/proposta.html'),'utf8');
(async()=>{
  const browser = await chromium.launch();
  const variants = [['img','BLACK_ZONE_BUSINESS_EXPERIENCE_YUMI_KATAOKA.pdf'],['img-lite','BLACK_ZONE_BUSINESS_EXPERIENCE_YUMI_KATAOKA_WHATSAPP.pdf']];
  fs.mkdirSync(path.join(root,'entrega'),{recursive:true});
  for (const [dir,out] of variants){
    const htmlPath = path.join(root,'src','_build_'+dir+'.html');
    fs.writeFileSync(htmlPath, tpl.replaceAll('{{IMG}}',dir));
    const page = await browser.newPage();
    await page.goto('file://'+htmlPath,{waitUntil:'networkidle'});
    await page.evaluate(()=>document.fonts.ready);
    if(dir==='img'){
      // overflow check
      const issues = await page.evaluate(()=>{
        const r=[];document.querySelectorAll('.page').forEach((p,i)=>{
          const pb=p.getBoundingClientRect();
          p.querySelectorAll('*').forEach(el=>{
            if(el.closest('.photo')||el.closest('.stage')) return;
            const b=el.getBoundingClientRect(); if(!b.width) return;
            if(el.scrollHeight>el.clientHeight+2 && getComputedStyle(el).overflow!=='visible') r.push([i+1,'scroll',el.className,el.textContent.slice(0,40)]);
            if(b.right>pb.right+1||b.bottom>pb.bottom+1) r.push([i+1,'out',el.className,el.textContent.slice(0,40)]);
          });
        });return r;});
      console.log('issues', JSON.stringify(issues.slice(0,40)));
      await page.setViewportSize({width:1123,height:794});
      const n = await page.locator('.page').count();
      fs.mkdirSync(path.join(root,'preview'),{recursive:true});
      for(let i=0;i<n;i++){ await page.locator('.page').nth(i).screenshot({path:path.join(root,'preview',`p${String(i+1).padStart(2,'0')}.png`)}); }
    }
    await page.pdf({path:path.join(root,'entrega',out),width:'297mm',height:'210mm',printBackground:true,preferCSSPageSize:true});
    if(dir==='img'){
      const p2 = await browser.newPage({viewport:{width:1123,height:794},deviceScaleFactor:2.5});
      await p2.goto('file://'+htmlPath,{waitUntil:'networkidle'}); await p2.evaluate(()=>document.fonts.ready);
      await p2.locator('.page').first().screenshot({path:path.join(root,'entrega','BLACK_ZONE_BUSINESS_EXPERIENCE_CAPA.jpg'),type:'jpeg',quality:92});
    }
    await page.close();
  }
  await browser.close();
})();
