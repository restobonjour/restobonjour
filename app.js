const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'), F=n=>Number(n).toLocaleString('fr-FR')+' F';
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let demo=false,auth,off,ready,db,menu=[],cfg={},pay=[],me=null,view='menu',tab='orders',cart=load('cart',[]),timer,last=null;
const STAT=['nouvelle','en préparation','prête','en livraison','terminée','annulée'];
const col=n=>db.collection(n), all=async q=>(await q.get()).docs.map(d=>({id:d.id,...d.data()}));
addEventListener('unhandledrejection',e=>alert('Action impossible : '+e.reason.message));
async function go(v){view=v;document.body.classList.toggle('page',v==='staff');scrollTo(0,0);
 if(v==='staff'){if(location.hash!=='#connexion')history.pushState(null,'','#connexion')}else if(location.hash)history.replaceState(null,'',location.pathname);off&&off();off=null;if(v==='cart')await refresh();render()}
const total=()=>cart.reduce((t,l)=>t+l.p*l.q,0);
function bar(){const b=$('#bar');b.hidden=!cart.length||view!=='menu';b.textContent='Voir le panier : '+F(total())}
async function refresh(){demo=false;try{menu=(await all(col('menu'))).sort((a,b)=>a.num-b.num);cfg={ouvert:false,frais:500,tel:'',adresse:'',...(await col('config').doc('main').get()).data()};pay=await all(col('paiements'));}catch(e){menu=[];pay=[];cfg={frais:500,tel:'',adresse:''}}
 if(!menu.length){demo=true;cfg.ouvert=false;menu=SEED.map(([nom,categorie,prix,prix2,dispo],i)=>({id:'p'+(i+1),num:i+1,nom,categorie,prix,prix2,dispo}))}
 $('#info').innerHTML=`${demo?'Commandes bientôt disponibles':cfg.ouvert?'Ouvert':'Fermé'}. ${esc(cfg.adresse)} ${cfg.tel?`<a style="color:#fff" href="tel:${esc(cfg.tel)}">${esc(cfg.tel)}</a>`:''}`}
function add(id,big){const m=menu.find(x=>x.id===id),k=id+'-'+big,l=cart.find(x=>x.k===k);
 l?l.q=Math.min(50,l.q+1):cart.push({k,id,big,q:1,n:m.nom+(big?' (grand)':''),p:big?m.prix2:m.prix});save('cart',cart);bar()}
function qty(i,d){cart[i].q=Math.min(50,cart[i].q+d);if(cart[i].q<1)cart.splice(i,1);save('cart',cart);render()}
function list(q=''){return [...new Set(menu.map(m=>m.categorie))].map(c=>{const r=menu.filter(m=>m.categorie===c&&m.nom.toLowerCase().includes(q.toLowerCase()));
 return r.length?`<h2>${esc(c)}</h2>`+r.map(m=>`<div class="l"><b>${esc(m.nom)}</b><span>${m.dispo?`<button onclick="add('${m.id}',false)">${F(m.prix)} +</button> ${m.prix2?`<button onclick="add('${m.id}',true)">${F(m.prix2)} +</button>`:''}`:'<small>Indisponible</small>'}</span></div>`).join(''):''}).join('')}
function render(){bar();const a=$('#app');
 if(view==='menu')a.innerHTML=`<input placeholder="Chercher un plat" oninput="$('#ls').innerHTML=list(this.value)"><div id="ls">${list()}</div>`;
 if(view==='cart')a.innerHTML=!cart.length?'<p>Votre panier est vide. Choisissez un plat dans le menu.</p>':
  cart.map((l,i)=>`<div class="l"><b>${esc(l.n)}</b><span><button onclick="qty(${i},-1)">−</button> ${l.q} <button onclick="qty(${i},1)">+</button> ${F(l.p*l.q)}</span></div>`).join('')+
  `<form onsubmit="order(event)"><input name="nom" placeholder="Votre nom" required maxlength="60"><input name="tel" type="tel" placeholder="Téléphone" required pattern="[0-9+ ]{8,20}">
  <select name="mode" onchange="adr.hidden=adr.required=this.value!=='livraison';sum(this.value)"><option value="retrait">Je passe récupérer</option><option value="livraison">Livraison (+${F(cfg.frais)})</option></select>
  <input id="adr" name="adresse" placeholder="Quartier et repères" hidden maxlength="200"><textarea name="note" placeholder="Précisions (piment, heure…)" maxlength="300"></textarea>
  <div class="c"><b>Payez d’abord par Mobile Money</b><p id="sum">À envoyer : <b>${F(total())}</b></p>${pay.filter(p=>p.actif).map(p=>`<p>${esc(p.reseau)} : <b>${esc(p.numero)}</b> (${esc(p.titulaire)})</p>`).join('')}<p><small>Envoyez le montant exact, puis recopiez l’ID de transaction reçu par SMS.</small></p>
  <select name="reseau" required aria-label="Réseau utilisé">${pay.filter(p=>p.actif).map(p=>`<option>${esc(p.reseau)}</option>`).join('')}</select><input name="payeur" type="tel" placeholder="Numéro qui a payé" required pattern="[0-9+ ]{8,20}"><input name="ref" placeholder="ID de transaction" required minlength="6" maxlength="40"></div><button ${cfg.ouvert&&pay.some(p=>p.actif)?'':'disabled'}>${demo?'Commandes bientôt disponibles, ne payez pas':!cfg.ouvert?'Restaurant fermé':pay.some(p=>p.actif)?'J’ai payé, commander':'Paiement indisponible, ne payez pas'}</button></form>`;
 if(view==='track')track();if(view==='staff')staff()}
function sum(m){$('#sum').innerHTML=`À envoyer : <b>${F(total()+(m==='livraison'?cfg.frais:0))}</b>`}
async function order(e){e.preventDefault();const b=e.target.querySelector('button:last-child');b.disabled=true;
 const d=Object.fromEntries(new FormData(e.target)),ref=d.ref.toUpperCase().replace(/[^A-Z0-9.-]/g,''),o=col('orders').doc();
 const items=cart.map(l=>({id:l.id,big:l.big,q:l.q,n:l.n,p:l.p}));
 try{const w=db.batch();w.set(col('refs').doc(ref),{order:o.id});
 w.set(o,{nom:d.nom,tel:d.tel,mode:d.mode,adresse:d.adresse||'',note:d.note,reseau:d.reseau,payeur:d.payeur,ref,items,total:total()+(d.mode==='livraison'?cfg.frais:0),statut:'nouvelle',paye:false,created:Date.now()});await w.commit()}
 catch{b.disabled=false;return alert('Commande refusée : ID de transaction déjà utilisé, restaurant fermé ou connexion coupée. Ne payez pas une seconde fois, appelez le restaurant.')}
 save('last',o.id);cart=[];save('cart',cart);go('track')}
async function track(){const a=$('#app'),id=load('last',null);if(!id)return a.innerHTML='<p>Aucune commande passée depuis ce téléphone.</p>';
 off=col('orders').doc(id).onSnapshot(d=>{const o=d.data();a.innerHTML=o?`<div class="c"><h2>Commande ${d.id.slice(0,5).toUpperCase()}</h2><p>Statut : <b>${esc(o.statut)}</b></p><p>Total : ${F(o.total)}</p><p>${o.paye?'Paiement confirmé':'Paiement en cours de vérification'}</p></div>`:'<p>Commande introuvable.</p>'})}
async function staff(){const a=$('#app'),session=(await ready,auth.currentUser);
 let why='';me=null;if(session){try{me=(await col('profiles').doc(session.uid).get()).data();why=!me?'aucun document à cet identifiant dans la collection profiles':'le champ actif doit être true (type boolean)'}catch(e){why='lecture refusée, publiez firestore.rules ('+e.code+')'}}
 if(!me?.actif)return a.innerHTML=`<h2>Connexion de l’équipe</h2><form onsubmit="login(event)"><input name="email" type="email" placeholder="E-mail" required><input name="password" type="password" placeholder="Mot de passe" required><button>Se connecter</button></form>${session?'<p>Ce compte n’est pas autorisé : ${why}.</p><p>Projet : ${esc(firebaseConfig.projectId)}<br>Votre UID : <b style="word-break:break-all;user-select:all">${session.uid}</b></p><p><button onclick="logout()">Changer de compte</button></p>':''}`;
 const tabs=[['orders','Commandes'],['dishes','Menu'],['money','Paiement'],...(me.role==='admin'?[['team','Comptes'],['conf','Réglages']]:[])];
 a.innerHTML=`<p>${esc(me.nom)} (${me.role}) <button onclick="logout()">Se déconnecter</button></p><p>${tabs.map(t=>`<button onclick="tab='${t[0]}';go('staff')">${t[1]}</button>`).join(' ')}</p><div id="pane"></div>`;
 ({orders,dishes,money,team,conf})[tab]();}
async function login(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));await auth.signInWithEmailAndPassword(d.email,d.password);go('staff')}
async function logout(){await auth.signOut();last=null;tab='orders';go('staff')}
function beep(){try{const c=new AudioContext(),o=c.createOscillator();o.connect(c.destination);o.start();o.stop(c.currentTime+.4)}catch{}}
function orders(){off=col('orders').orderBy('created','desc').limit(100).onSnapshot(q=>{const r=q.docs.map(d=>({id:d.id,...d.data()})),p=$('#pane');if(!p||tab!=='orders'||view!=='staff')return;
 if(last!==null&&r[0]?.created>last)beep();last=r[0]?.created??0;
 const t=r.filter(o=>o.statut==='terminée'&&new Date(o.created).toDateString()===new Date().toDateString());
 p.innerHTML=`<p>Aujourd’hui : <b>${t.length}</b> terminées, <b>${F(t.reduce((s,o)=>s+o.total,0))}</b></p>`+r.map(o=>`<div class="c"><b>${o.id.slice(0,5).toUpperCase()}, ${esc(o.nom)}</b> <a href="tel:${esc(o.tel)}">${esc(o.tel)}</a><br><small>${new Date(o.created).toLocaleString('fr-FR')}, ${o.mode} ${esc(o.adresse)}</small><br>${o.items.map(i=>`${i.q} × ${esc(i.n)}`).join('<br>')}<br><i>${esc(o.note)}</i><br><b>${F(o.total)}</b>${o.total!==due(o)?` <b style="color:#c00">Attention : au menu, ${F(due(o))}</b>`:''}<br>${esc(o.reseau)}, payé par ${esc(o.payeur)}, ID ${esc(o.ref)}<br>${o.paye?'<b>Paiement confirmé</b>':`<button onclick="payOk('${o.id}',${o.total})">Confirmer le paiement</button>`}<select onchange="setStat('${o.id}',this.value)">${STAT.map(s=>`<option ${s===o.statut?'selected':''}>${s}</option>`).join('')}</select></div>`).join('')})}
function due(o){return o.items.reduce((t,i)=>{const m=menu.find(x=>x.id===i.id);return t+(m?(i.big?m.prix2:m.prix):0)*i.q},o.mode==='livraison'?cfg.frais:0)}
async function setStat(id,statut){try{await col('orders').doc(id).update({statut})}catch{alert('Confirmez d’abord le paiement.');go('staff')}}
async function dishes(id){await refresh();const m=menu.find(x=>x.id===id)||{num:menu.length+1,nom:'',categorie:'Plats',prix:'',prix2:'',dispo:true};
 $('#pane').innerHTML=(demo&&me.role==='admin'?'<button onclick="seed()">Importer le menu du restaurant</button>':'')+`<form class="c" onsubmit="saveDish(event,'${id||''}')"><b>${id?'Modifier le plat':'Ajouter un plat'}</b>${[['num','Ordre','number'],['nom','Nom','text'],['categorie','Catégorie','text'],['prix','Prix','number'],['prix2','Prix grand (facultatif)','number']].map(([k,l,t])=>`<input name="${k}" type="${t}" min="0" placeholder="${l}" aria-label="${l}" value="${esc(m[k])}" ${k==='prix2'?'':'required'}>`).join('')}<label><input style="width:auto" type="checkbox" name="dispo" ${m.dispo?'checked':''}> Disponible</label><br><button>Enregistrer</button></form>`+
 (demo?[]:menu).map(x=>`<div class="l"><span>${esc(x.nom)}, ${F(x.prix)}${x.dispo?'':' <small>(indisponible)</small>'}</span><span><button onclick="dishes('${x.id}')">Modifier</button> <button onclick="delDish('${x.id}')">Supprimer</button></span></div>`).join('')}
async function saveDish(e,id){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.dispo=!!d.dispo;d.num=+d.num;d.prix=+d.prix;d.prix2=d.prix2?+d.prix2:null;await (id?col('menu').doc(id):col('menu').doc()).set(d);dishes()}
async function seed(){const w=db.batch();SEED.forEach(([nom,categorie,prix,prix2,dispo],i)=>w.set(col('menu').doc('p'+(i+1)),{num:i+1,nom,categorie,prix,prix2,dispo}));w.set(col('config').doc('main'),{ouvert:true,frais:500,tel:'',adresse:''});await w.commit();dishes()}
async function delDish(id){if(confirm('Supprimer ce plat ?')){await col('menu').doc(id).delete();dishes()}}
async function team(){const r=await all(col('profiles'));
 $('#pane').innerHTML=`<form class="c" onsubmit="createUser(event)"><b>Créer un compte gestionnaire</b><input name="nom" placeholder="Nom" required><input name="email" type="email" placeholder="E-mail" required><input name="password" placeholder="Mot de passe (8 caractères min.)" minlength="8" required><button>Créer le compte</button></form>`+
 r.map(u=>`<div class="l"><span>${esc(u.nom)} (${u.role})</span>${u.role==='admin'?'':`<button onclick="toggle('${u.id}',${!u.actif})">${u.actif?'Désactiver':'Réactiver'}</button>`}</div>`).join('')}
async function createUser(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
 const t=(firebase.apps.find(a=>a.name==='tmp')||firebase.initializeApp(firebaseConfig,'tmp')).auth();await t.setPersistence('none');
 const u=await t.createUserWithEmailAndPassword(d.email,d.password);await col('profiles').doc(u.user.uid).set({nom:d.nom,role:'gestionnaire',actif:true});await t.signOut();alert('Compte créé');team()}
async function toggle(id,actif){await col('profiles').doc(id).update({actif});team()}
function conf(){$('#pane').innerHTML=`<form onsubmit="saveConf(event)"><input name="adresse" placeholder="Adresse" value="${esc(cfg.adresse)}"><input name="tel" placeholder="Téléphone" value="${esc(cfg.tel)}"><input name="frais" type="number" min="0" aria-label="Frais de livraison" value="${cfg.frais}"><label><input style="width:auto" type="checkbox" name="ouvert" ${cfg.ouvert?'checked':''}> Ouvert aux commandes</label><br><button>Enregistrer</button></form>`}
async function saveConf(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.ouvert=!!d.ouvert;d.frais=+d.frais;await col('config').doc('main').set(d);await refresh();alert('Réglages enregistrés')}
let prompt_;addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('#install').hidden=false});
$('#ib').onclick=async()=>{if(prompt_){prompt_.prompt();prompt_=null;$('#install').hidden=true}else alert('Sur iPhone : bouton Partager, puis « Sur l’écran d’accueil ».')};
if(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone)$('#install').hidden=false;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
(async()=>{if(!firebaseConfig.apiKey)return $('#app').innerHTML='<p>Site à configurer : remplissez config.js (voir LISEZMOI).</p>';
 try{firebase.initializeApp(firebaseConfig);db=firebase.firestore();auth=firebase.auth();ready=new Promise(f=>auth.onAuthStateChanged(f));addEventListener('popstate',()=>go(location.hash==='#connexion'?'staff':'menu'));await refresh();go(location.hash==='#connexion'?'staff':'menu')}catch{$('#app').textContent='Connexion impossible. Vérifiez Internet puis rechargez la page.'}})();
