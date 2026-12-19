const mb=document.getElementById('mbtn'),mn=document.getElementById('mnav');
mb.addEventListener('click',()=>{const o=mn.classList.toggle('open');mb.setAttribute('aria-expanded',o);mb.textContent=o?'Chiudi':'Menu'});
mn.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mn.classList.remove('open');mb.setAttribute('aria-expanded','false');mb.textContent='Menu'}));
document.querySelectorAll('[data-area]').forEach(a=>a.addEventListener('click',()=>{document.getElementById('svc').value=a.dataset.area}));
document.getElementById('qform').addEventListener('submit',e=>{e.preventDefault();document.getElementById('qnote').hidden=false});
