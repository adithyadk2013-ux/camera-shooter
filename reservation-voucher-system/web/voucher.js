/* The printed voucher, taken unchanged from Reservation-Voucher-System-Offline.html.
   The company settings are passed in instead of being a global. */
window.V=(function(){
var VCSS='.v{background:#fff;color:#111;font:13px/1.4 Cambria,Georgia,serif;padding:18px;border:1px solid #ccc}'
+'.v .hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.v .co b{font-size:21px;font-style:italic;display:block;margin-bottom:2px}'
+'.v .logo{font-size:23px;font-style:italic;font-weight:700;text-align:right;line-height:1.1;color:#333}'
+'.v .ttl{font:700 17px Arial,Helvetica,sans-serif;border-bottom:3px solid #111;margin:18px 0 8px;padding-bottom:3px}'
+'.v .hn{display:flex;border:1.5px solid #111;margin-bottom:12px;font-style:italic}.v .hn b{padding:5px 9px;border-right:1.5px solid #111}.v .hn span{padding:5px 14px;font-weight:700}'
+'.v .info{display:grid;grid-template-columns:1.25fr 1fr;border:1.5px solid #111}.v .info>div{padding:6px 10px}.v .info>div:first-child{border-right:1.5px solid #111}'
+'.v .kv{display:flex;gap:6px;padding:2px 0}.v .kv b{width:105px;flex:none}.v .kv span{flex:1}'
+'.v .cat{margin-top:14px}.v .cat b{display:inline-block;width:110px}.v .cat i{border:1px solid #bbb;padding:3px 10px;display:inline-block;min-width:150px}'
+'.v table{border-collapse:collapse;margin:6px 0 12px;font-size:12px}.v th,.v td{border:1px solid #bbb;padding:3px 12px;text-align:center}.v th{font-weight:700}'
+'.v .two{display:grid;grid-template-columns:1.15fr 1fr;gap:16px}.v .rm{border:1px solid #bbb;min-height:120px;padding:8px;white-space:pre-wrap}'
+'.v .sec{font-weight:700;margin:12px 0 4px}.v .sg .kv{border-bottom:1px solid #ddd}.v .sg .kv b{width:95px}.v .pre{white-space:pre-wrap;margin:4px 0}'
+'.v .am{min-height:130px;white-space:pre-wrap;padding:4px 2px}'
+'.v .pt{border:1px solid #bbb}.v .pt .r{display:flex}.v .pt .r+.r{border-top:1px solid #bbb}.v .pt .r>b{width:130px;padding:6px 8px;flex:none}.v .pt .r>div{padding:6px 8px;flex:1}'
+'.v .ft{text-align:center;font-weight:700;margin-top:14px}';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fd(s){var m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?m[3]+'-'+MO[+m[2]-1]+'-'+m[1].slice(2):(s||'')}
function cnt(n){n=Number(n)||0;return n>0?String(n).padStart(2,'0'):'-'}
function today(){var d=new Date(),p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function vno(b){return b.voucherNo||b.ref||''}
function kv(k,v){return '<div class="kv"><b>'+k+'</b><span>'+esc(v)+'</span></div>'}
function voucherHTML(b,S){
 var rooms=(b.rooms||[]).map(function(r){return '<tr><td>'+esc(r.type)+'</td><td>'+esc(r.n)+'</td><td>'+esc(r.basis)+'</td><td>'+esc(r.cur)+'</td><td>'+esc(r.rate)+'</td></tr>'}).join('');
 var instr=String(b.otherInstr||'').split('\n').filter(function(x){return x.trim()}).map(function(x){return '• '+esc(x.trim())}).join('<br>');
 var sg=[['Avb Con By',b.avbBy||S.avb],['Rate Con By',b.rateBy||S.rate],['File Handler',b.fileHandler||S.fh],['Reservation',b.reservation||S.res]].map(function(x){return kv(x[0],x[1])}).join('');
 return '<div class="v"><div class="hd"><div class="co"><b>'+esc(S.name)+'</b>'+esc(S.addr)+'<br>Tel : '+esc(S.tel)+'<br>Email : '+esc(S.email)+'<br>Web : '+esc(S.web)+'</div><div class="logo">'+esc(S.logo)+'</div></div>'
 +'<div class="ttl">RESERVATION VOUCHER &nbsp;&nbsp;–&nbsp;&nbsp; '+esc(String(b.type||'New Booking').toUpperCase())+'</div>'
 +'<div class="hn"><b>Hotel Name</b><span>'+esc(b.hotel)+'</span></div>'
 +'<div class="info"><div>'+kv('Tour No',b.tourNo)+kv('Guest Name',b.guest)+kv('Nationality',b.nationality)+kv('Check In Date',fd(b.checkin))+kv('No of Nights',b.nights)+'</div>'
 +'<div>'+kv('Date',fd(b.date))+kv('Voucher No',vno(b))+kv('Adults',cnt(b.adults))+kv('Children',cnt(b.children))+kv('Infants',cnt(b.infants))+'</div></div>'
 +'<div class="cat"><b>Room Category</b><i>'+esc(b.category)+'</i></div>'
 +'<table><tr><th>Room Type</th><th>No of Rooms</th><th>Basis</th><th>Currency</th><th>Room Rates</th></tr>'+rooms+'</table>'
 +'<div class="two"><div><div class="sec">Remarks / Special Requests</div><div class="rm">'+esc(b.remarks)+'</div></div>'
 +'<div class="sg" style="padding-top:22px">'+sg+'<div class="pre" style="margin-top:12px">For payment inquiries, please contact:</div><div class="pre" style="margin-top:10px">'+esc(S.pay)+'</div></div></div>'
 +'<div class="sec" style="margin-top:16px">Amendment Remarks</div><div class="am">'+esc(b.amend)+'</div>'
 +'<div class="pt"><div class="r"><b>Payments Terms</b><div><b>'+esc(b.payTerms)+'</b></div></div><div class="r"><b style="color:#444;font-weight:400">Other Instructions</b><div>'+instr+'</div></div></div>'
 +'<div class="ft">'+esc(S.foot)+'</div></div>';
}
return {css:VCSS,esc:esc,fd:fd,today:today,vno:vno,html:voucherHTML};
})();
