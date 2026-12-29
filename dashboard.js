(()=>{
'use strict';
const {lines,lots}=Supply;
let events = lots;
const report = (at, location, product) => Supply.report(at, location, product, events);
const  $=s=>document.getElementById(s);
const site=$('site'),sku=$('sku'),day=$('day'),modal=$('detail'),names={North:'北仓',South:'南仓'};
const days=Array.from({length:7},(_,i)=>'2026-05-'+String(i+4).padStart(2,'0'));
for(const d of days)day.add(new Option('5 月 '+Number(d.slice(-2))+' 日',d));
const pct=r=>r.base?(100*r.otif).toFixed(1)+'%':'—';
const quality=x=>!x.mature?['neutral','未到期']:x.short?['missing','缺 '+x.short+' 件']:!x.pass?['late','迟到补齐']:['ok',x.extra?'准时 · 超收':'准时交齐'];
// A future date may appear on the axis but never contributes a point.
function history(){
 const all=days.slice(0,day.selectedIndex+1).map(t=>report(t,site.value,sku.value));
 let points='',frags=['<g font-family="sans-serif" font-size="12" text-anchor="middle" fill="#3b536a">'];
 const loc=i=>46+i*56;
 for(let j=0;j<=2;j++)frags.push('<path d="M32 '+(24+j*35)+'h383" stroke="#e2eaf1"/><text x="15" y="'+(28+j*35)+'">'+(100-50*j)+'</text>');
 frags.push('<path stroke="#8497ad" stroke-dasharray="3 4" d="M'+loc(all.length-1)+' 18V153"/>');
 days.forEach((d,i)=>{let x=loc(i),r=all[i];frags.push('<text x="'+x+'" y="174" fill="'+(r?'#31475f':'#a9b7c9')+'">'+d.slice(-2)+'日</text>');if(!r)return;
 const h=r.overdue*3;
 if(h)frags.push('<rect x="'+(x-11)+'" y="'+(149-h)+'" width="22" height="'+h+'" fill="#f5a16d"/><text x="'+x+'" y="'+(144-h)+'" fill="#8b421a">'+r.overdue+'件</text>');
 if(r.base){
 const y=94-r.otif*70;points+=x+','+y+' ';
 frags.push('<circle fill="#164ea3" cx="'+x+'" cy="'+y+'" r="4"><title>'+d+' '+pct(r)+'</title></circle><text x="'+x+'" y="'+(y-11)+'" fill="#164ea3">'+pct(r)+'</text>');
 }});
 $('timeline').innerHTML=frags.join('')+'<polyline points="'+points+'" stroke="#164ea3" stroke-width="2" fill="none"/></g>';
 const r=all.at(-1),prev=all.at(-2);
 $('explain').textContent=!r.base?'当日无到期有效订单，准时率不计。':prev&&prev.overdue>r.overdue&&prev.base===r.base&&prev.hit===r.hit?'缺口减少 '+(prev.overdue-r.overdue)+' 件。补货发生在到期日后，准时交齐行数没有增加。':'所选日有 '+r.base+' 行到期，'+r.hit+' 行按时交齐。只展示所选日及以前的历史。';
}
// Reconcile the drawer to the same date and the same duplicate policy as the KPIs.
function show(x,trigger){
 const [id,wh,item,qty,cancel,placed]=lines.find(r=>r[0]===x.id);
 $('title').textContent=x.id+' · '+names[wh]+' / '+item;
 const raw=events.filter(r=>r[1]===id&&r[2]<=day.value);
 const dedup=[...new Map(raw.map(q=>[q[0],q])).values()];
 $('ledger').innerHTML='<p>下单 '+placed+'<br>应到 '+x.due+'<br>复盘截止 '+day.value+'</p><h3>应收 '+qty+' − '+cancel+' = '+x.required+' 件</h3>'+
 (raw.length?'<table><thead><tr><th>批号</th><th>日期</th><th>数量</th></tr></thead><tbody>'+dedup.map(([k,,d,q])=>'<tr><td>'+k+'</td><td>'+d+'</td><td>'+q+'</td></tr>').join('')+'</tbody></table>':'<p>尚无收货。</p>')+
 '<p class="note">已去重 '+(raw.length-dedup.length)+' 条完全相同的事件。</p><h3>'+quality(x)[1]+'</h3><p>'+(x.mature?'到期日末收货 '+x.onDay+' 件。':'尚未到期，暂不计入准时率。')+'当前收货 '+x.got+' 件，缺 '+x.short+' 件，超收 '+x.extra+' 件。</p>';
 modal.onclose=()=>trigger.focus();modal.showModal();
}
function render(){
 let r;
 try {
   r = report(day.value, site.value, sku.value);
 } catch (error) {
   $('report').hidden = true;
   $('blocked').hidden = false;
   $('reason').textContent = error.message === 'Conflicting lot: s2'
     ? '同批号 s2 存在 5 件和 10 件两条互相冲突的记录。请先核对原收货单，不能任选一条继续算。'
     : '收货记录无效，请核对批号、订单行和数量。';
   $('restore').focus();
   return;
 }
 $('blocked').hidden = true;
 $('report').hidden = false;
 $('kpis').innerHTML=[['按时且足量 · OTIF',pct(r),r.base?r.hit+' / '+r.base+' 行准时交齐':'没有到期订单'],['逾期缺口',r.overdue+' 件','仅计到期未齐行'],['超收数量',r.extra+' 件','不抵扣其他行']].map(([a,b,c])=>'<article><small>'+a+'</small><strong>'+b+'</strong><p>'+c+'</p></article>').join('');
 const grid=$('heat');grid.innerHTML='<span></span><span>P 类</span><span>Q 类</span>';
 for (const w of Object.keys(names)){
   const lbl=document.createElement('span');lbl.textContent=names[w];grid.append(lbl);
   for(const k of ['P','Q']){
     const d=report(day.value,w,k),chosen=site.value===w&&sku.value===k;
     const b=document.createElement('button');
     const c=!d.base?'neutral':d.overdue?'missing':d.hit===d.base?'ok':'late';
     b.className=c+(chosen?' chosen':'');
     b.setAttribute('aria-pressed',String(chosen));
     b.setAttribute('aria-label',names[w]+k+' 类 '+pct(d));
     b.innerHTML=pct(d)+'<small>'+(!d.base?'暂无到期':d.overdue?'缺 '+d.overdue+' 件':c==='ok'?'准时交齐':'迟到补齐')+'</small>';
     b.onclick=()=>{site.value=chosen?'*':w;sku.value=chosen?'*':k;render();$('heat').querySelector('button[aria-label^="'+names[w]+k+'"]').focus()};grid.append(b);
   }
 }
 const table=document.querySelector('tbody');table.replaceChildren();
 for(const x of r.rows){
   const [status,label]=quality(x),tr=table.insertRow();
   tr.innerHTML='<td>'+x.id+'</td><td>'+names[x.warehouse]+' / '+x.item+'</td><td>'+x.due.slice(-5)+'</td><td>'+x.got+' / '+x.required+'</td><td><span class="'+status+'">'+label+'</span></td><td><button aria-label="核对 '+x.id+'">核对</button></td>';
   const b=tr.querySelector('button');b.onclick=()=>show(x,b);
 }
 if(!r.rows.length)table.innerHTML='<tr><td colspan="6">该日期及筛选范围没有有效订单。</td></tr>';
 $('count').textContent=r.rows.length+' 行 · 含未到期 · 热图固定展示全仓';
 history();
}
function reset() {
  events = lots;
  day.value = '2026-05-08';
  site.value = sku.value = '*';
  render();
}
$('simulate').onclick = () => {
  day.value = '2026-05-07';
  site.value = sku.value = '*';
  events = lots.concat([['s2','A1','2026-05-07',10]]);
  render();
};
$('restore').onclick = () => {
  events = lots;
  render();
  day.focus();
};
site.onchange=sku.onchange=day.onchange=render;$('clear').onclick=reset;$('close').onclick=()=>modal.close();reset();
})();
