(()=>{
 const root=document.querySelector('#clinical-timeline')||document.body,bar=root.querySelector('.langPlace');
 const saved=new WeakMap(),placeholders=new Map(),words=new Map(Object.entries(window.mcWords));
 let lang='bg';try{lang=localStorage.getItem('mc-lang')||'bg'}catch{}
 if(!['bg','tr','en'].includes(lang))lang='bg';
 const normalize=x=>x.replace(/\s+/g,' ').trim();
 const translate=text=>{
  if(lang==='bg')return text;
  const i=lang==='en'?0:1,k=normalize(text);
  let translated=words.get(k)?.[i];
  if(!translated){
    const parts=k.match(/^(.+?)(\s*(?:[#%]|\([^()]+\)| · Всички| · \d+.*| ×))$/);
    if(parts&&words.has(parts[1]))translated=words.get(parts[1])[i]+parts[2].replace('Всички',words.get('Всички')[i]);
    const n=k.match(/^Събития · (\d+) от (\d+)$/);
    if(n)translated=['Events','Olaylar'][i]+' · '+n[1]+' / '+n[2];
    if(/^\d+.* записа$/.test(k))translated=k.replace(/записа$/,['records','kayıt'][i]);
    if(/^(Обновено|Проверено) /.test(k))translated=k.replace(/^\S+/,['Checked','Kontrol'][i]);
  }
  return translated?text.replace(/\S[\s\S]*\S|\S/,translated):text;
 };
 const note=document.createElement('small');bar.append(note);
 for(const [code,label] of [['bg','Български'],['tr','Türkçe'],['en','English']]){
  const b=document.createElement('button');b.type='button';b.lang=code;b.textContent=label;b.onclick=()=>{lang=code;try{localStorage.setItem('mc-lang',lang)}catch{}apply()};bar.append(b);
 }
 function change(n){
  if(n.nodeType!==3||!n.parentElement||n.parentElement.closest('script,style,.langPlace,textarea,[contenteditable]'))return;
  let v=saved.get(n);
  if(!v||v.last!==n.data){v={original:n.data};saved.set(n,v)}
  if(!/[а-яА-Я]/.test(v.original))return;
  const el=n.parentElement;if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value;
  v.last=translate(v.original);
  if(n.data!==v.last)n.data=v.last;
 }
 function walk(node){
  if(node.nodeType===3)return change(node);
  const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);while(w.nextNode())change(w.currentNode);
  for(const p of [node,...node.querySelectorAll('input[placeholder]')]){
   if(!p.placeholder)continue;
   if(!placeholders.has(p))placeholders.set(p,p.placeholder);
   p.placeholder=translate(placeholders.get(p));
  }
 }
 const observer=new MutationObserver(records=>{
  observer.disconnect();
  for(const r of records){if(r.type==='characterData')change(r.target);else for(const n of r.addedNodes)if(n.isConnected&&[1,3].includes(n.nodeType))walk(n)}
  listen()
 });
 function listen(){if(lang!=='bg')observer.observe(root,{childList:true,subtree:true,characterData:true})}
 function apply(){
  observer.disconnect();root.lang=lang;
  note.textContent={bg:'',en:'Working translation · Check against the Bulgarian original.',tr:'Bilgi amaçlı çeviri · Bulgarca aslıyla karşılaştırın.'}[lang];
  for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.lang===lang));
  walk(root);listen()
 }
 apply()
})();
