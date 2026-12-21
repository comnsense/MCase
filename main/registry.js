const items=[...document.querySelectorAll('.episode')],search=document.querySelector('.regtools input'),toggle=document.querySelector('.regtools button')
const visible=()=>items.filter(el=>!el.hidden)
function sync(){
 for(const heading of document.querySelectorAll('#hospitalizations .month87')){
  let episode=heading.nextElementSibling;
  while(episode?.classList.contains('episode')&&episode.hidden)episode=episode.nextElementSibling;
  heading.hidden=!episode?.classList.contains('episode');
 }
 const list=visible()
 toggle.disabled=!list.length
 document.getElementById('nohits').hidden=!!list.length
 toggle.textContent=list.length&&list.every(el=>el.open)?'Свий всички':'Разгъни всички'
}
search.oninput=()=>{
 const query=search.value.toLowerCase().trim()
 items.forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(query))
 sync()
}
toggle.onclick=()=>{
 const list=visible(),expand=list.some(el=>!el.open)
 list.forEach(el=>el.open=expand)
 sync()
}
items.forEach(el=>el.addEventListener('toggle',sync))
