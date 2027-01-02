// Generate a root entry for Pages hosts that serve repository source instead
// of the staged artifact. Assets still come from the single canonical dist.
import {readFile,writeFile} from 'node:fs/promises';
const source=new URL('./dist/index.html',import.meta.url),target=new URL('../index.html',import.meta.url);
const entry=(await readFile(source,'utf8')).replace('<head>','<head>\n<!-- Generated entry from lyricframe-studio/dist/index.html; do not hand-edit. -->\n<base href="./lyricframe-studio/dist/">').replace('<a class="brand" href="./"','<a class="brand" href="../../"');
if(process.argv.includes('--check')){
 if(await readFile(target,'utf8')!==entry)throw Error('Root entry is stale. Run node lyricframe-studio/build-root-entry.mjs');
 console.log('PASS: generated root entry matches canonical Studio HTML.');
}else{await writeFile(target,entry);console.log('Generated root entry with canonical asset base.');}
