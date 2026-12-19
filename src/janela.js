importScripts('equipe.js');
const origem='__ORIGEM__';
const pesquisa=origem+'__PASTA__pesq_agendados.php?but=eagen';

chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id || sender.frameId!==0 || !sender.tab ||
     ![pesquisa,pesquisa.split('?')[0]].includes(sender.url?.split('#')[0]) || msg?.action!=='datas' ||
     !equipe.some(([code])=>code===msg.id)) return;
  const url=origem+'/agenda/consultaagenda/agendaspossiveis/id_sforma/__SERVICO__/id_upsorig/__UNIDADE__/id_profissional/'+msg.id;
  chrome.windows.create({url,type:'popup',focused:true,width:1160,height:680})
    .then(()=>reply(true),()=>reply(false));
  return true;
});
