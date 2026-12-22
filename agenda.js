(() => {
  'use strict';
  if(location.search && location.search!=='?but=eagen') return;
  let cancel;
  browser.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(sender.id===browser.runtime.id && msg?.action==='iniciar')
      reply(start(msg.request,false));
  });
  const keyReset='agenda-rapida:nova-agenda';
  const pending=JSON.parse(sessionStorage.getItem(keyReset)||'null');
  sessionStorage.removeItem(keyReset);
  const resume=!location.hash && pending?.expires>Date.now();
  start(resume ? pending.request : location.hash,resume);
  function start(request,resume){
    const id=request?.match(/^#agenda-rapida-(\d+)(?:-[MV])?$/)?.[1];
    const member=equipe.find(([code])=>code===id);
    if(!member) return false;
    const servico=member[2];
    cancel?.();
    document.dispatchEvent(new Event('agenda-rapida:cancelar'));
    cancel=stop;
    history.replaceState(history.state, '', location.pathname + location.search);
    const get = id => id==='profissional' || id==='classi'
      ? document.querySelector('select#'+id+',select[name="'+id+'"]')
      : document.getElementById(id);
    function select(field,value){
      field.focus();
      field.value=value;
      for(const event of ['input','change']) field.dispatchEvent(new Event(event,{bubbles:true}));
      if(document.activeElement===field) field.blur();
      else field.dispatchEvent(new FocusEvent('blur'));
    }
    const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    function destination(){
      const fields=[...document.querySelectorAll('select')].filter(s=>s!==get('classi') && s!==get('profissional'));
      const units=fields.filter(s=>/ups|unidade/i.test(s.name+' '+s.id) ||
        /ups\s*destino/i.test(s.closest('td')?.textContent||''));
      return (units.length?units:fields).find(s=>{
        const label=norm(s.selectedOptions[0]?.text||'').replace(/\s+/g,' ');
        const value=s.value.trim();
        if(/^\d+$/.test(value) && Number(value)!==22) return false;
        if(/^\d+\b/.test(label) && !/^0*22\b/.test(label)) return false;
        if(!/^0*22$/.test(value) && !/^0*22\b/.test(label)) return false;
        if(label.includes('rio grande')) return true;
        const row=s.closest('tr') || s.parentElement;
        return row && [...row.querySelectorAll('input:not([type=hidden])')].some(i=>
          norm(i.value).match(/^0*22\s*[-–]\s*centro\s+de\s+saude\s+rio\s+grande\b/));
      });
    }
    function ready(){return get('classi')?.value===servico && !!destination()}
    function valid(o){return /^\d+$/.test(o.value.trim()) && Number(o.value)>0 && !o.disabled && !!o.text.trim()}
    let started=false, refreshed=false, since=0, last='';
    function waitFor(message){
      if(last!==message){ last=message; since=Date.now() }
      return {message};
    }
    function check(){
      const field=get('classi');
      if(!started && field && !field.disabled && [...field.options].some(o=>o.value===servico)){
        started=true;
        if(field.value!==servico) select(field,servico);
      }
      if(!started || field?.value!==servico) return waitFor('Aguardando a especialidade '+especialidades[servico]+' ('+servico+')…');
      const unit=destination(), p=get('profissional');
      const count=p?[...p.options].filter(valid).length:0;
      if(!unit) return waitFor('Não consegui confirmar a UPS Destino 22. Profissionais encontrados: '+count+'.');
      if(!p || !count || p.disabled){
        const reason=!p?'campo Profissional ausente':!count?'lista ainda vazia':'campo Profissional desativado';
        const waiting=waitFor('Unidade 22 confirmada. Aguardando o sistema ('+reason+').');
        if(!refreshed && Date.now()-since>3500 && !unit.disabled && !count){
          refreshed=true;
          select(unit,unit.value);
        }
        return waiting;
      }

      last='';
      return {items:[...p.options].filter(valid).map(o=>({id:o.value,label:o.text}))};
    }
    const deadline=Date.now()+25000;
    function warn(text){
      stop();
      console.warn('Agenda Rápida — '+text);
    }
    // O sistema pode substituir o select e repopular as opções mais de uma vez.
    let field, target, snapshot, stableSince, attempts=0, confirmedSince=0;
    function reset(){
      field=target=null;
      confirmedSince=0;
    }
    function stop(){
      if(cancel!==stop) return;
      cancel=null;
      sessionStorage.removeItem(keyReset);
      clearInterval(timer);
      for(const type of ['pointerdown','keydown','change'])
        document.removeEventListener(type,manual,true);
    }
    function manual(event){
      if(event.isTrusted) stop();
    }
    for(const type of ['pointerdown','keydown','change'])
      document.addEventListener(type,manual,true);

    // Nova Agenda pode limpar o formulário no lugar ou navegar na mesma aba.
    // Firefox restaura valores antigos após o F5 mesmo quando a nova página veio vazia.
    if(resume){
      for(const id of ["classi","profissional"]){
        const campo=get(id);
        if(campo && !campo.disabled && campo.options[0]?.value==="" &&
           ![...campo.options].some(o=>o.defaultSelected && o.value)) campo.selectedIndex=0;
      }
    }
    let resetting=!!resume, cleanSince=0, prepared=false;
    function prepare(now){
      const button=get('nova_agenda');
      const specialty=get('classi');
      const blank=specialty && !specialty.disabled && !Number(specialty.value) &&
        !Number(get('profissional')?.value);
      if(!resetting && button && !button.disabled){
        resetting=true;
        sessionStorage.setItem(keyReset,JSON.stringify({request,expires:now+25000}));
        for(const id of ["classi","profissional"]) get(id)?.setAttribute("autocomplete","off");
        button.click();
        return false;
      }
      if(!blank){ cleanSince=0; return false }
      if(!cleanSince) cleanSince=now;
      if(now-cleanSince<600) return false;
      sessionStorage.removeItem(keyReset);
      return true;
    }

    function tick(){
      const now=Date.now();
      if(!prepared){
        if(now>deadline) return warn('Nova Agenda não limpou os campos. Confira a pesquisa.');
        prepared=prepare(now);
        if(!prepared) return;
      }
      const result=check();
      const p=get('profissional');
      const option=result.items && [...p.options].find(o=>valid(o) && o.value.trim()===id);
      if(now>deadline)
        return warn(result.message || (option?'A seleção não estabilizou. Confira o profissional no sistema.':'Profissional indisponível para esta especialidade nesta unidade.'));
      if(!option) return reset();
      if(!norm(option.text).includes(norm(member[1].split(' ').at(-1))))
        return warn('O nome no sistema mudou. Confira o profissional manualmente.');

      const key=JSON.stringify(result.items);
      if(field!==p || target!==option || snapshot!==key){
        field=p;
        target=option;
        snapshot=key;
        stableSince=now;
        confirmedSince=0;
        return;
      }
      if(now-stableSince<1100) return;
      if(p.selectedOptions[0]!==option || !attempts){
        if(attempts>=3) return warn('O sistema redefiniu a seleção. Escolha o profissional manualmente.');
        attempts++;
        confirmedSince=0;
        stableSince=now;
        select(p,option.value);
        return;
      }
      if(!confirmedSince) confirmedSince=now;
      if(now-confirmedSince<400) return;
      const btn=get('agendas_possiveis');
      if(!btn || btn.disabled || !ready() || p!==get('profissional') || p.value.trim()!==id) return;
      stop();
      btn.focus();
      if(!ready() || get('profissional')!==p || p.value.trim()!==id || btn.disabled) return;
      let blocked=false;
      const markBlocked=()=>{blocked=true};
      btn.addEventListener('agenda-rapida:bloqueado',markBlocked);
      const unhandled=btn.dispatchEvent(new CustomEvent('agenda-rapida:abrir',{detail:request+':'+servico,bubbles:true,cancelable:true}));
      btn.removeEventListener('agenda-rapida:bloqueado',markBlocked);
      if(unhandled) btn.click();
      if(blocked && ready() && get('profissional')?.value.trim()===id){
        browser.runtime.sendMessage({action:'datas',id}).then(ok=>{
          if(!ok) warn('Abra Agendas Possíveis pelo botão do sistema.');
        }).catch(()=>warn('Confira se a extensão está ativa.'));
      }
    }
    const timer=setInterval(()=>{
      try { tick() }
      catch { warn('Confira os campos da agenda no sistema.') }
    },150);
    return true;
  }
})();
