(function(){var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('button[data-strip]').forEach(function(b){b.onclick=function(){var s=document.getElementById(b.getAttribute('data-strip'));s.scrollBy({left:(+b.getAttribute('data-d'))*s.clientWidth*.8,behavior:still?'auto':'smooth'})}});
if(!still&&'IntersectionObserver' in window){document.querySelectorAll('video.autov').forEach(function(v){new IntersectionObserver(function(e){if(e[0].isIntersecting){v.play().catch(function(){})}else{v.pause()}},{threshold:.35}).observe(v)})}
})();
