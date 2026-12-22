(() => {
  // Consumir uma única vez, na própria aba e somente após o F5 automático.
  const chaveEspera='agenda-rapida:espera';
  const prazo=Number(sessionStorage.getItem(chaveEspera));
  sessionStorage.removeItem(chaveEspera);
  if(prazo>Date.now() && !location.hash &&
     performance.getEntriesByType('navigation')[0]?.type==='reload'){
    window.addEventListener('load',()=>{
      if(!location.hash) location.replace('/gemusphp/agenda/pesq_espera.php?but=eesp');
    },{once:true});
  }

  document.addEventListener('agenda-rapida:abrir',event=>{
    const match=String(event.detail).match(/^#agenda-rapida-(\d+)(?:-([MV]))?:(1090|1210|1012|2010)$/);
    if(!match) return;
    const run=new AbortController();
    document.addEventListener('agenda-rapida:cancelar',()=>run.abort(),{once:true});
    const [,id,turno,servico]=match;
    const caminho='/agenda/consultaagenda/agendaspossiveis/id_sforma/'+servico+'/id_upsorig/22/id_profissional/'+id;
    const selecionado=()=>document.querySelector('select#profissional,select[name="profissional"]')?.value.trim()===id &&
      document.querySelector('select#classi,select[name="classi"]')?.value===servico;

    const calendario=new Intl.DateTimeFormat('pt-BR',{
      timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric'
    });
    function chaveData(valor){
      const partes=valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if(!partes) return null;
      const [,dia,mes,ano]=partes.map(Number);
      const data=new Date(Date.UTC(ano,mes-1,dia));
      if(data.getUTCDate()!==dia || data.getUTCMonth()!==mes-1) return null;
      return ano*10000+mes*100+dia;
    }
    function linha(doc){
      const hoje=chaveData(calendario.format(new Date()));
      let melhor=null, proxima=Infinity;
      for(const tr of doc.querySelectorAll('tr[id^="agendaspossiveis_linha_"]')){
        if(!tr.getClientRects().length) continue;
        const cell=campo=>tr.querySelector('td[id$="-'+campo+'"]');
        const texto=campo=>(cell(campo)?.textContent||'').trim().toUpperCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
        const periodo=texto('turno');
        if(!(turno==='M'?['M','MATUTINO','MANHA']:['V','VESPERTINO','TARDE']).includes(periodo)) continue;
        const dia=chaveData(texto('data'));
        if(!dia || dia<hoje || dia>=proxima) continue;
        const codigo=campo=>texto(campo).replace(/\s/g,'').match(/\((\d+)\)$/)?.[1];
        if(codigo('profissional')!==id || codigo('ups_destino')!=='22' || codigo('sforma')!==servico) continue;
        melhor=cell('data');
        proxima=dia;
        if(dia===hoje) break;
      }
      return melhor;
    }

    // Use a própria linha do sistema para devolver a data à pesquisa.
    let atualizacaoAgendada=false;
    function atualizar(atraso=1500){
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
        if(run.signal.aborted || cancelado) return;
        if(servico==='1090') sessionStorage.setItem(chaveEspera,String(Date.now()+60000));
        location.reload();
      },atraso);
    }
    function processando(doc){
      return /\bprocessando\b/i.test(doc.body?.innerText || '') ||
        [...doc.querySelectorAll('img[alt*="processando" i]')].some(img=>img.getClientRects().length);
    }
    function acompanhar(win,painelFechado){
      const limite=Date.now()+30000;
      let anterior,desde,manual=false,observado;
      const cancelar=ev=>{if(ev.isTrusted) manual=true};
      const timer=setInterval(()=>{
        try {
          if(run.signal.aborted || !win || win.closed || manual || Date.now()>limite)
            return clearInterval(timer);
          if(!selecionado()){ anterior=null; return }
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
          // A linha já inicia o processamento com um único clique.
          if(processando(doc) || processando(document)) return;
          clearInterval(timer);
          alvo.click();
          let inicio=0;
          const fim=Date.now()+30000;
          const retorno=setInterval(()=>{
            if(run.signal.aborted || manual || Date.now()>fim) return clearInterval(retorno);
            if(painelFechado ? painelFechado() : win.closed){
              clearInterval(retorno);
              return atualizar();
            }
            if(win.closed || !doc.defaultView) return clearInterval(retorno);
            // O painel pode permanecer aberto mesmo após o servidor receber a escolha.
            if(!processando(doc) && !processando(document)){
              inicio=0;
              return;
            }
            if(!inicio) inicio=Date.now();
            if(Date.now()-inicio>=1000){
              clearInterval(retorno);
              atualizar(0);
            }
          },150);
        } catch {clearInterval(timer)}
      },150);
    }

    // Uma janela criada por browser.windows não tem window.opener.
    // M e V usam o painel mesmo quando o navegador permite abrir outra aba.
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
          if(!selecionado() || win.location.pathname.replace(/\/$/,'')!==caminho) throw Error();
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
    if(turno){
      if(!selecionado()) return;
      // Se o usuário repetir o clique diretamente, acompanhe também
      // a janela nativa sem criar outro painel ou repetir a pesquisa.
      const retry=new AbortController();
      run.signal.addEventListener('abort',()=>retry.abort(),{once:true});
      setTimeout(()=>retry.abort(),45000);
      document.addEventListener('change',ev=>{if(ev.isTrusted) retry.abort()},{signal:retry.signal});
      button.addEventListener('click',ev=>{
        if(!ev.isTrusted || !selecionado()) return;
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
      return;
    }

    // O clique no nome continua abrindo a lista para escolha manual.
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
      if(blocked && !opened) button.dispatchEvent(new Event('agenda-rapida:bloqueado'));
    }
  },{capture:true});
})();
