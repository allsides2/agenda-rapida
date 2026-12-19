(() => {
  document.addEventListener('agenda-rapida:abrir',event=>{
    const match=String(event.detail).match(/^#agenda-rapida-(\d+)(?:-([MV]))?$/);
    if(!match) return;
    const run=new AbortController();
    document.addEventListener('agenda-rapida:cancelar',()=>run.abort(),{once:true});
    const [,id,turno]=match;
    const caminho='/agenda/consultaagenda/agendaspossiveis/id_sforma/__SERVICO__/id_upsorig/__UNIDADE__/id_profissional/'+id;
    const hoje=()=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date());
    const data=hoje();
    const selecionado=()=>document.querySelector('select#profissional,select[name="profissional"]')?.value.trim()===id &&
      document.querySelector('select#classi,select[name="classi"]')?.value==='__SERVICO__';

    function linha(doc){
      const candidatas=[];
      for(const tr of doc.querySelectorAll('tr[id^="agendaspossiveis_linha_"]')){
        const cell=campo=>tr.querySelector('td[id$="-'+campo+'"]');
        const texto=campo=>cell(campo)?.textContent.trim()||'';
        if(texto('data')!==data || texto('turno').toUpperCase()!==turno) continue;
        if(!texto('profissional').endsWith('('+id+')') || !/\(__UNIDADE__\)$/.test(texto('ups_destino'))) continue;
        if(!/ACOLHIMENTO\s*\(__SERVICO__\)/i.test(texto('sforma')) || !tr.getClientRects().length) continue;
        candidatas.push(cell('data'));
      }
      return candidatas.length===1 ? candidatas[0] : null;
    }

    // Use a própria linha do sistema para devolver a data à pesquisa.
    let atualizacaoAgendada=false;
    function atualizar(){
      if(atualizacaoAgendada) return;
      atualizacaoAgendada=true;
      let cancelado=false;
      const cancelar=ev=>{if(ev.isTrusted) cancelado=true};
      for(const tipo of ['pointerdown','keydown','change','pagehide'])
        window.addEventListener(tipo,cancelar,true);
      // Dê tempo para o retorno assíncrono do sistema antes do F5.
      setTimeout(()=>{
        for(const tipo of ['pointerdown','keydown','change','pagehide'])
          window.removeEventListener(tipo,cancelar,true);
        if(!run.signal.aborted && !cancelado && hoje()===data) location.reload();
      },1500);
    }
    function acompanhar(win,painelFechado){
      const limite=Date.now()+15000;
      let anterior,desde,manual=false,observado;
      const cancelar=ev=>{if(ev.isTrusted) manual=true};
      const timer=setInterval(()=>{
        try {
          if(run.signal.aborted || !win || win.closed || manual || !selecionado() || hoje()!==data || Date.now()>limite)
            return clearInterval(timer);
          if(win.location.pathname.replace(/\/$/,'')!==caminho) return;
          const doc=win.document;
          if(doc.readyState!=='complete') return;
          if(doc!==observado){
            observado=doc;
            doc.addEventListener('pointerdown',cancelar,true);
            doc.addEventListener('keydown',cancelar,true);
          }
          const alvo=linha(doc);
          if(!alvo || alvo!==anterior){ anterior=alvo; desde=Date.now(); return }
          if(Date.now()-desde<450) return;
          clearInterval(timer);
          // A linha já inicia o processamento com um único clique.
          alvo.click();
          const fim=Date.now()+30000;
          const retorno=setInterval(()=>{
            if(run.signal.aborted || manual || Date.now()>fim) return clearInterval(retorno);
            if(painelFechado ? painelFechado() : win.closed){
              clearInterval(retorno);
              atualizar();
            }
          },150);
        } catch {clearInterval(timer)}
      },150);
    }

    // Uma janela criada por chrome.windows não tem window.opener.
    // Em caso de bloqueio, mantenha o formulário de origem no mesmo documento.
    function painel(){
      const dialog=document.createElement('dialog');
      dialog.style.cssText='width:min(1150px,94vw);height:80vh;padding:10px;border:1px solid #aaa;border-radius:10px';
      const fechar=document.createElement('button');
      fechar.type='button';
      fechar.textContent='Fechar';
      fechar.onclick=()=>dialog.close();
      const frame=document.createElement('iframe');
      frame.style.cssText='display:block;width:100%;height:calc(100% - 36px);border:0';
      frame.title='Agendas Possíveis';
      frame.dataset.agendaRetorno=caminho;
      frame.src=caminho;
      let finalizado=false;
      function finalizar(){
        if(finalizado) return;
        finalizado=true;
        // Ocultar sem destruir o contexto que ainda pode estar devolvendo
        // a data e o turno de forma assíncrona para o formulário.
        dialog.close();
        setTimeout(()=>dialog.remove(),30000);
      }
      frame.addEventListener('agenda-rapida:finalizar',finalizar);
      dialog.append(fechar,frame);
      dialog.onclose=()=>{if(!finalizado) dialog.remove()};
      frame.onload=()=>{
        try {
          const win=frame.contentWindow;
          if(win.location.pathname.replace(/\/$/,'')!==caminho) throw Error();
          win.opener=window;
          win.close=finalizar;
          acompanhar(win,()=>finalizado);
        } catch {
          dialog.close();
          document.getElementById('agendas_possiveis')?.focus();
        }
      };
      document.body.append(dialog);
      run.signal.addEventListener('abort',()=>dialog.remove(),{once:true});
      dialog.showModal();
    }

    const button=document.getElementById('agendas_possiveis');
    if(!button || button.disabled || event.target!==button) return;
    event.preventDefault();
    const original=window.open;
    let blocked=false, opened;
    function observe(...args){
      const result=Reflect.apply(original,window,args);
      if(result) opened=result;
      else if(result===null && !/noopener|noreferrer/i.test(String(args[2]||''))) blocked=true;
      return result;
    }
    try {
      window.open=observe;
      button.click();
    } finally {
      if(window.open===observe) window.open=original;
      if(turno && opened) acompanhar(opened);
      if(blocked && !opened){
        if(turno && selecionado()){
          // Se o usuário repetir o clique diretamente, acompanhe também
          // a janela nativa sem criar outro painel ou repetir a pesquisa.
          const retry=new AbortController();
          run.signal.addEventListener('abort',()=>retry.abort(),{once:true});
          setTimeout(()=>retry.abort(),45000);
          document.addEventListener('change',ev=>{if(ev.isTrusted) retry.abort()},{signal:retry.signal});
          button.addEventListener('click',ev=>{
            if(!ev.isTrusted || !selecionado() || hoje()!==data) return;
            const abrir=window.open;
            function capturar(...args){
              const win=Reflect.apply(abrir,window,args);
              if(win) acompanhar(win);
              return win;
            }
            window.open=capturar;
            setTimeout(()=>{if(window.open===capturar) window.open=abrir},0);
          },{capture:true,once:true,signal:retry.signal});
          painel();
        }
        else if(!turno) button.dispatchEvent(new Event('agenda-rapida:bloqueado'));
      }
    }
  },{capture:true});
})();
