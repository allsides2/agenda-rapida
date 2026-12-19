import {readFileSync,writeFileSync,mkdirSync,readdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
import {preparar} from './modelo.mjs';
const {preencher,equipeJS}=preparar(JSON.parse(readFileSync('config.local.json','utf8')));
mkdirSync('dist',{recursive:true});
for(const arquivo of readdirSync('src')){
  const entrada='src/'+arquivo, saida='dist/'+arquivo;
  if(arquivo.endsWith('.png')) copyFileSync(entrada,saida);
  else writeFileSync(saida,preencher(readFileSync(entrada,'utf8')));
}
writeFileSync('dist/equipe.js',equipeJS);
console.log('Extensão pronta na pasta dist.');
