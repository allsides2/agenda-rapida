import {preparar} from './modelo.mjs';
const campo=document.querySelector('textarea');
const botao=document.querySelector('button');
const status=document.querySelector('#status');
const modelo=await (await fetch('config.exemplo.json')).text();
campo.value=modelo;
botao.disabled=false;
botao.onclick=async()=>{
  botao.disabled=true;
  try {
    const config=JSON.parse(campo.value);
    const {preencher,equipeJS}=preparar(config);
    if(config.origem===JSON.parse(modelo).origem) throw Error('Substitua o endereço de exemplo pelo endereço do sistema.');
    const pasta=await window.showDirectoryPicker({mode:'readwrite'});
    for await(const nome of pasta.keys()) throw Error('Escolha uma pasta vazia para preservar seus arquivos.');
    const arquivos=['16.png','48.png','128.png','popup.css','popup.js','popup.html','agenda.js','clique.js','retorno.js','janela.js','equipe.js','manifest.json'];
    for(const nome of arquivos){
      let dados=equipeJS;
      if(nome!=='equipe.js'){
        const resposta=await fetch('src/'+nome);
        if(!resposta.ok) throw Error('Arquivo ausente em src/'+nome);
        dados=nome.endsWith('.png')?await resposta.blob():preencher(await resposta.text());
      }
      const arquivo=await pasta.getFileHandle(nome,{create:true});
      const destino=await arquivo.createWritable();
      await destino.write(dados);
      await destino.close();
    }
    status.textContent='Pronto! Em chrome://extensions/, clique em Carregar sem compactação e escolha a pasta “'+pasta.name+'”.';
    campo.value=modelo;
  }catch(e){
    status.textContent=e.name==='AbortError'?'Seleção cancelada.':e instanceof SyntaxError?'Confira as vírgulas e aspas do JSON.':e.message;
  }finally{botao.disabled=false}
};
