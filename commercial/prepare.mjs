import {mkdir,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const dest=resolve(root,'staging');
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
await cp(resolve(root,'../dist'),dest,{recursive:true});
const html=await readFile(resolve(dest,'index.html'),'utf8');
const auth=await readFile(resolve(root,'auth-panel.html'),'utf8');
const style=await readFile(resolve(root,'cloud.css'),'utf8');
let next=html.replace('</style>',style+'</style>').replace('<body>','<body class="commercial-locked">').replace('<header class="app-header"',auth+'<header class="app-header"');
if(!next.includes('id="authGate"')) throw Error('Header injection failed');
next=next.replace('</main>','<section class="view" id="view-family" hidden><div id="familyPanel"></div></section></main>');
next=next.replace('<section class="panel" id="appearance">','<section class="panel" id="cloudProfile"></section><section class="panel"><div class="row"><div><h2>Family goals</h2><p class="muted">Save with invited family members.</p></div><button id="openFamily" class="solid">Open</button></div></section><section class="panel" id="appearance">');
next=next.replace('All topics are saved on this device. Export a backup to keep your records safe or move them to another device.','Your signed-in account syncs savings across devices. Export backups for an additional copy.').replace('All plans and markings stay in your device\'s browser storage. Clearing browser data can remove them. Export a backup regularly.','Your personal plans sync to your account. Shared family goals are visible only to invited members.');
next=next.replace('Your tracker can be used offline after its first load.','An internet connection is required for account sync.');
next=next.replace('<script src="./app.js?v=16"></script>','<script src="./app.js?v=16"></script><script type="module" src="./cloud.js"></script>');
await writeFile(resolve(dest,'index.html'),next);
let app=await readFile(resolve(dest,'app.js'),'utf8');
// Commercial edition starts empty, then loads only the authenticated user’s state.
app=app.replace(/;try\{const data=JSON\.parse\(localStorage\.getItem\(key\)\)\?\?JSON\.parse\(localStorage\.getItem\(legacyKey\)\);app=importData\(data\)\?\?app\}catch\{\}/,';');
app=app.replace("try{localStorage.setItem(key,JSON.stringify(app));$('storageError').hidden=true}catch{$('storageError').hidden=false}","window.SavingsCloud?.changed(structuredClone(app));");
app=app.replace("if(!['home','daily','topics','reports','settings'].includes(page))", "if(!['home','daily','topics','reports','settings','family'].includes(page))");
app=app.replace("if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});","");
// Persist legacy local app data only through user-initiated JSON backup import; never auto-import into a new account.
app+='\nwindow.SavingsBridge={get:()=>structuredClone(app),load(raw){const fresh=raw?importData(raw):{version:3,sampleCleanupDone:true,overallCap:null,activeId:null,schemes:[]};if(!fresh)throw Error("Invalid savings sync payload");app=fresh;state=app.schemes.find(s=>s.id===app.activeId)??null;selected="";checkinDrafts.clear();ensureBaselines();fillForm();setupRows();},go:page=>navigate(page),toast};\n';
await writeFile(resolve(dest,'app.js'),app);
await cp(resolve(root,'cloud.js'),resolve(dest,'cloud.js'));
await cp(resolve(root,'cloud.css'),resolve(dest,'cloud.css'));
