const form=document.querySelector('#brief');let text='';if(form)form.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form));text=`PRODUCT VIDEO BRIEF
Product: ${d.product.trim()}
Audience: ${d.audience.trim()}
Verified fact: ${d.fact.trim()}
Next step: ${d.cta.trim()}

SHOT PLAN
S01 / Context: show the audience problem.
S02 / Evidence: show the verified fact using accurate assets.
S03 / Next step: make the desired action clear.

REVIEW
[ ] Verify product appearance against source assets.
[ ] Support factual claims with evidence.
[ ] Check continuity and mobile captions.
[ ] Verify asset permissions.
[ ] Record reviewer feedback and revision decisions.

Planning template, not generated footage or validated claims.`;document.querySelector('#result').textContent=text;document.querySelector('#download').disabled=false});document.querySelector('#download')?.addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='framebrief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});