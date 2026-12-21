'use strict';
const sectors=['Vacina','Curativo','Triagem','Medicação IM','Medicação EV'];
const clock=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'America/Sao_Paulo'});
const editor=document.querySelector('dialog');
const form=editor.querySelector('form');
const buttons=[];
function active({start,end},now){
  if(!start) return true;
  return start<end ? now>=start && now<end : now>=start || now<end;
}
function sectorButton(id,name){
  const key='setores-'+id;
  const button=document.createElement('button');
  button.className='tags';
  let saved=JSON.parse(localStorage.getItem(key)||'[]');
  function refresh(){
    const now=clock.format(new Date());
    const visible=saved.filter(item=>active(item,now));
    button.replaceChildren();
    for(const item of visible){
      const chip=document.createElement('span');
      chip.dataset.index=item.index;
      chip.textContent=sectors[item.index];
      button.append(chip);
    }
    if(!visible.length) button.textContent=saved.length?'◷ Horários':'+ Setor';
    const details=saved.map(x=>sectors[x.index]+(x.start?' '+x.start+'–'+x.end:'')).join(', ');
    button.title='Editar setores de '+name+(details?' · '+details:'');
    button.setAttribute('aria-label',button.title);
  }
  buttons.push(refresh);
  refresh();
  button.onclick=()=>{
    editor.querySelector('h1').textContent=name;
    const panel=form.querySelector('article');
    panel.replaceChildren();
    const fields=sectors.map((label,index)=>{
      const row=document.createElement('div');
      row.innerHTML='<label><input type="checkbox"><span></span></label><input type="time"> até <input type="time">';
      row.querySelector('span').textContent=label;
      const [check,start,end]=row.querySelectorAll('input');
      start.setAttribute('aria-label','Início de '+label);
      end.setAttribute('aria-label','Fim de '+label);
      const item=saved.find(x=>x.index===index);
      check.checked=!!item;
      start.value=item?.start||'';
      end.value=item?.end||'';
      function validate(){
        start.disabled=end.disabled=!check.checked;
        start.required=!!end.value;
        end.required=!!start.value;
        end.setCustomValidity(start.value && start.value===end.value?'Escolha horários diferentes.':'');
      }
      row.oninput=validate;
      validate();
      panel.append(row);
      return {check,start,end,index};
    });
    form.onsubmit=event=>{
      event.preventDefault();
      const next=fields.filter(x=>x.check.checked).map(x=>({
        index:x.index,start:x.start.value,end:x.end.value
      }));
      localStorage.setItem(key,JSON.stringify(next));
      saved=next;
      refresh();
      editor.close();
    };
    editor.showModal();
  };
  return button;
}
editor.querySelector('#cancel').onclick=()=>editor.close();
let minute=clock.format(new Date());
setInterval(()=>{
  const now=clock.format(new Date());
  if(now!==minute){
    minute=now;
    buttons.forEach(refresh=>refresh());
  }
},1000);
