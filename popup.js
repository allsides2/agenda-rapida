'use strict';
const list=document.querySelector('#list');
const statusLine=document.querySelector('footer');
let opening=false;
async function openDates(id,shift=''){
  if(opening) return;
  opening=true;
  try {
    const agenda='https://smspalhoca.g-mus.com.br/gemusphp/agenda/';
    const base=agenda+'pesq_agendados.php';
    const pesquisa=base+'?but=eagen';
    const request='#agenda-rapida-'+id+(shift?'-'+shift:'');
    const [tab]=await browser.tabs.query({active:true,currentWindow:true});
    const current=tab?.url?.split('#')[0];
    const url=pesquisa+request;
    if(current===pesquisa || current===base){
      // A aba pode ter sido aberta antes da instalação ou atualização.
      const started=await browser.tabs.sendMessage(tab.id,{action:'iniciar',request},{frameId:0})
        .catch(()=>false);
      if(!started){
        await browser.tabs.update(tab.id,{url:current+request});
        await browser.tabs.reload(tab.id);
      }
    }else if(current?.startsWith(agenda)){
      // Volte à pesquisa na própria aba, inclusive de Atendidos e Cancelados.
      await browser.tabs.update(tab.id,{url});
    }else{
      await browser.tabs.create({active:true,url});
    }
    window.close();
  } catch {
    opening=false;
    statusLine.textContent='Não foi possível abrir o sistema. Tente novamente.';
  }
}
function render(){
  list.replaceChildren();
  let grupo;
  for(const [id,name,servico] of equipe){
    if(grupo?.dataset.servico!==servico){
      grupo=document.createElement('section');
      grupo.dataset.servico=servico;
      const h=document.createElement('h2');
      h.textContent=especialidades[servico];
      h.title='Especialidade '+servico;
      grupo.append(h);
      list.append(grupo);
    }
    const button=document.createElement('button');
    const badge=document.createElement('b');
    const row=document.createElement('div');
    badge.textContent=name[0]+name.split(' ').at(-1)[0];

    badge.ariaHidden='true';
    button.title='Consultar outras datas · '+name+' ('+id+')';
    if(servico!=='1090') button.append(badge);
    button.append(name);
    button.onclick=()=>openDates(id);
    button.className='name';
    row.append(button);
    if(servico==='1090') row.append(sectorButton(id,name));
    for(const [code,title] of [['M','Matutino'],['V','Vespertino']]){
      const shift=document.createElement('button');
      shift.textContent=code;
      shift.className='shift '+code;
      shift.title=title+' · hoje ou próxima data do turno · '+name;
      shift.setAttribute('aria-label',shift.title);
      shift.onclick=()=>openDates(id,code);
      row.append(shift);
    }
    grupo.append(row);
  }
}
render();
