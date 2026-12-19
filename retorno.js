// Apenas no painel criado pela extensão. O sistema pode guardar a referência
// à pesquisa durante a inicialização, antes do evento load do iframe.
(() => {
  if(window===top || parent!==top) return;
  try {
    const frame=window.frameElement;
    if(!frame || frame.dataset.agendaRetorno!==location.pathname ||
       parent.location.pathname!=='/gemusphp/agenda/pesq_agendados.php') return;
    window.opener=parent;
    window.close=()=>frame.dispatchEvent(new Event('agenda-rapida:finalizar'));
  } catch { /* Não interferir em telas de outra origem. */ }
})();
