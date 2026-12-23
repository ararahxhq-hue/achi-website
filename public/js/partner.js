// The partner registration ("Lavora con noi"). Like the quote form, it has no server
// behind it yet: it opens the visitor's own email with the registration written out,
// addressed to ACHI. Nothing is stored on the site.
(function(){
  const form=document.getElementById('pform'); if(!form) return;
  const TO='inquiries@achiscaffolding.com';
  const $=id=>document.getElementById(id), v=id=>$(id).value.trim();
  const type=()=>form.querySelector('input[name=ptype]:checked').value;
  const picked=n=>[...form.querySelectorAll('input[name='+n+']:checked')].map(i=>i.value);
  // show only the fields that fit the kind of partner
  function fit(){ const t=type(); form.querySelectorAll('[data-for]').forEach(el=>{ el.hidden=!el.dataset.for.split(' ').includes(t); }); }
  form.querySelectorAll('input[name=ptype]').forEach(r=>r.addEventListener('change',fit)); fit();
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const note=$('pnote'), t=type(), mob=v('pmob').replace(/^\+39$/,''), mail=v('pmail');
    note.hidden=false;
    if(!mob&&!mail){ note.textContent="Scrivi un cellulare o un'email, così possiamo risponderti."; $('pmob').focus(); return; }
    if(!$('pok').checked){ note.textContent='Per registrarti serve il tuo consenso a essere contattato: spunta la casella qui sopra.'; $('pok').focus(); return; }
    const jobs=picked('pjob'), firm=t==='Azienda';
    const rows=[['Tipo',t],['Cosa fa',jobs.join(', ')],['Azienda',firm?v('pco'):''],['P.IVA',firm?v('pvat'):''],
      ['Persone in squadra',firm?v('pteam'):''],['Anni di esperienza',firm?'':v('pyears')],['Zona di lavoro',v('pzone')],
      ['Ha già',picked('pdoc').join(', ')],['Nome',(v('pfirst')+' '+v('plast')).trim()],['Cellulare',mob],['Email',mail],
      ['Presentazione',v('pabout')],['Consenso al contatto','sì']].filter(r=>r[1]);
    const url='mailto:'+TO+'?subject='+encodeURIComponent('Registrazione partner: '+t+(jobs.length?', '+jobs.join(', '):''))+'&body='+encodeURIComponent(rows.map(r=>r[0]+': '+r[1]).join('\n'));
    const a=document.createElement('a'); a.href=url; a.hidden=true; document.body.appendChild(a); a.click(); a.remove();
    note.textContent='Si apre la tua email con la registrazione già scritta: premi Invia. Puoi allegare i documenti alla stessa email. Se non si apre, scrivici a '+TO+'.';
  });
})();
