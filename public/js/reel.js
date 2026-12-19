(function(){var v=document.getElementById('reelv'),b=document.getElementById('reelb'),s=document.getElementById('strip');
var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function lab(){b.textContent=v.paused?'Riproduci':'Pausa';b.setAttribute('aria-pressed',v.paused?'true':'false')}
b.onclick=function(){if(v.paused){v.play().catch(function(){})}else{v.pause()}};
v.addEventListener('play',lab);v.addEventListener('pause',lab);v.addEventListener('error',function(){b.style.display='none'},true);
if(!still&&'IntersectionObserver' in window){new IntersectionObserver(function(e){if(e[0].isIntersecting){v.play().catch(function(){})}else{v.pause()}},{threshold:.35}).observe(v)}
lab();
function go(d){s.scrollBy({left:d*s.clientWidth*.8,behavior:still?'auto':'smooth'})}
document.getElementById('stl').onclick=function(){go(-1)};document.getElementById('str').onclick=function(){go(1)};
})();
