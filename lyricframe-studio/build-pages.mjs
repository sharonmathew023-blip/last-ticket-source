import {cp,mkdir,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const studio=fileURLToPath(new URL('./',import.meta.url)),root=resolve(studio,'..'),out=resolve(root,'_site');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
await cp(resolve(studio,'dist'),out,{recursive:true});
const redirect=target=>'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>LyricFrame Studio</title><meta http-equiv="refresh" content="0;url='+target+'"><link rel="canonical" href="'+target+'"><a href="'+target+'">Open LyricFrame Studio</a>';
// Preserve old bookmarks without keeping a second live studio.
for(const [file,target] of [['scene-plan.html','./?director=json'],['book.html','./'],['lyricframe-studio/index.html','../'],['lyricframe-studio/dist/index.html','../../'],['lyricframe-studio/dist/scene-plan.html','../../?director=json'],['lyricframe-studio/dist/book.html','../../']]){
 const path=resolve(out,file);await mkdir(dirname(path),{recursive:true});await writeFile(path,redirect(target));
}
// Preserve the previously published original film at its existing URL;
// do not incorporate it into the studio or alter its bytes.
await cp(resolve(root,'The_Last_Ticket_Fixed.html'),resolve(out,'The_Last_Ticket_Fixed.html'));
await writeFile(resolve(out,'.nojekyll'),'');
console.log('Root Studio and backward-compatible routes built.');
