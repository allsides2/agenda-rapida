import {readFileSync,writeFileSync,mkdirSync,readdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const {origem,pasta,unidade,nome,servico,equipe}=JSON.parse(readFileSync('config.local.json','utf8'));
const codigo=x=>typeof x==='string' && /^[1-9]\d*$/.test(x);
if(!/^https:\/\/[a-z0-9.-]+$/.test(origem) || new URL(origem).origin!==origem ||
   !/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(pasta) ||
   !codigo(unidade) || !codigo(servico) || !/^[\p{L}\d][\p{L}\d -]*$/u.test(nome) ||
   !Array.isArray(equipe) || !equipe.length ||
   !equipe.every(item=>Array.isArray(item) && codigo(item[0]) && typeof item[1]==='string' && item[1].trim()) ||
   new Set(equipe.map(item=>item[0])).size!==equipe.length)
  throw Error('Confira os campos de config.local.json.');
const simples=nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/ +/g,' ');
const valores={ORIGEM:origem,PASTA:pasta,UNIDADE:unidade,SERVICO:servico,
  TITULO:nome,NOME:simples,PADRAO:simples.replaceAll(' ','\\s+')};
mkdirSync('dist',{recursive:true});
for(const arquivo of readdirSync('src')){
  const entrada='src/'+arquivo, saida='dist/'+arquivo;
  if(arquivo.endsWith('.png')) copyFileSync(entrada,saida);
  else {
    const texto=readFileSync(entrada,'utf8').replace(/__([A-Z]+)__/g,(_,chave)=>{
      if(!Object.hasOwn(valores,chave)) throw Error(chave);
      return valores[chave];
    });
    writeFileSync(saida,texto);
  }
}
writeFileSync('dist/equipe.js','const equipe = '+JSON.stringify(equipe,null,2)+';\n');
console.log('Extensão pronta na pasta dist.');
