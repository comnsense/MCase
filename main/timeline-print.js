/* Print the selected timeline events, with all nested details expanded temporarily. */
(() => {
 const timeline = document.getElementById('clinical-timeline');
 const button = document.getElementById('timelinePrint');
 if (!timeline || !button) return;
 let snapshot = null;
 const prepare = () => {
   if (snapshot || timeline.hidden || timeline.classList.contains('route-hidden')) return;
   snapshot = [...timeline.querySelectorAll('details')].map(d => [d,d.open]);
   for (const [d] of snapshot) d.open = true;
   document.body.classList.add('mc-print-timeline');
 };
 const restore = () => {
   if (!snapshot) return;
   for (const [d,open] of snapshot) d.open = open;
   snapshot = null;
   document.body.classList.remove('mc-print-timeline');
 };
 window.addEventListener('beforeprint',prepare);
 window.addEventListener('afterprint',restore);
 button.addEventListener('click',() => {
   prepare();
   try { window.print(); } catch (e) { restore(); throw e; }
 });
})();
