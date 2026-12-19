const mb=document.getElementById('mbtn'),mn=document.getElementById('mnav');
mb.addEventListener('click',()=>{const o=mn.classList.toggle('open');mb.setAttribute('aria-expanded',o);mb.textContent=o?'Chiudi':'Menu'});
mn.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mn.classList.remove('open');mb.setAttribute('aria-expanded','false');mb.textContent='Menu'}));
document.querySelectorAll('[data-area]').forEach(a=>a.addEventListener('click',()=>{document.getElementById('svc').value=a.dataset.area}));
// The quote form has no server behind it yet: it opens the visitor's own email
// with the request written out, addressed to ACHI. Nothing is stored on the site.
const QUOTE_TO='inquiries@achiscaffolding.com';
document.getElementById('qform').addEventListener('submit',e=>{
  e.preventDefault();
  const v=id=>document.getElementById(id).value.trim(),note=document.getElementById('qnote');
  const mob=v('mob').replace(/^\+39$/,''),mail=v('mail');
  note.hidden=false;
  if(!mob&&!mail){note.textContent="Scrivi un cellulare o un'email, così possiamo risponderti.";document.getElementById('mob').focus();return}
  const rows=[['Servizio',v('svc')],['Inizio lavori',v('when')],['Città',v('city')],['Via',v('street')],['Descrizione',v('desc')],
    ['Nome',(v('first')+' '+v('last')).trim()],['Cellulare',mob],['Email',mail],['Azienda',v('co')],['P.IVA',v('vat')]].filter(r=>r[1]);
  const url='mailto:'+QUOTE_TO+'?subject='+encodeURIComponent('Richiesta di preventivo: '+v('svc'))+'&body='+encodeURIComponent(rows.map(r=>r[0]+': '+r[1]).join('\n'));
  const a=document.createElement('a');a.href=url;a.hidden=true;document.body.appendChild(a);a.click();a.remove();
  note.textContent='Si apre la tua email con la richiesta già scritta: premi Invia. Se non si apre, scrivici a '+QUOTE_TO+'.';
});
