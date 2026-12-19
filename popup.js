'use strict';
const list=document.querySelector('#list');
const search=document.querySelector('input');
const statusLine=document.querySelector('footer');
document.querySelector('#close').onclick=()=>window.close();
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
let opening=false;
async function openDates(id,shift=''){
  if(opening) return;
  opening=true;
  try {
    const agenda='https://smspalhoca.g-mus.com.br/gemusphp/agenda/';
    const base=agenda+'pesq_agendados.php';
    const pesquisa=base+'?but=eagen';
    const request='#agenda-rapida-'+id+(shift?'-'+shift:'');
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const current=tab?.url?.split('#')[0];
    const url=pesquisa+request;
    if(current===pesquisa || current===base){
      // A aba pode ter sido aberta antes da instalação ou atualização.
      const started=await chrome.tabs.sendMessage(tab.id,{action:'iniciar',request},{frameId:0})
        .catch(()=>false);
      if(!started){
        await chrome.tabs.update(tab.id,{url:current+request});
        await chrome.tabs.reload(tab.id);
      }
    }else if(current?.startsWith(agenda)){
      // Volte à pesquisa na própria aba, inclusive de Atendidos e Cancelados.
      await chrome.tabs.update(tab.id,{url});
    }else{
      await chrome.tabs.create({active:true,url});
    }
    window.close();
  } catch {
    opening=false;
    statusLine.textContent='Não foi possível abrir o sistema. Tente novamente.';
  }
}
function render(){
  list.replaceChildren();
  for(const [id,name] of equipe){
    if(!norm(id+' '+name).includes(norm(search.value))) continue;
    const button=document.createElement('button');
    const badge=document.createElement('b');
    const row=document.createElement('div');
    badge.textContent=name[0]+name.split(' ').at(-1)[0];

    badge.ariaHidden='true';
    button.title=id+' - '+name;
    button.append(badge,document.createTextNode(name));
    button.onclick=()=>openDates(id);
    button.className='name';
    row.append(button);
    for(const [code,title] of [['M','Matutino'],['V','Vespertino']]){
      const shift=document.createElement('button');
      shift.textContent=code;
      shift.className='shift '+code;
      shift.title=title+' de hoje · '+name;
      shift.setAttribute('aria-label',shift.title);
      shift.onclick=()=>openDates(id,code);
      row.append(shift);
    }
    list.append(row);
  }
  statusLine.textContent=list.childElementCount?'Clique no nome para consultar outras datas.':'Nenhum profissional encontrado.';
}
search.oninput=render;
search.onkeydown=e=>{
  if(e.key==='Enter' && list.childElementCount===1) list.querySelector('.name').click();
};
render();
