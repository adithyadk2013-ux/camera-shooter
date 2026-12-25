/* The printed voucher. Same layout as the original RESERVATION page, plus tour and payment lines. */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? m[3] + '-' + MONTHS[m[2] - 1] + '-' + m[1].slice(2) : s || ''; };
  const count = (n) => (Number(n) > 0 ? String(n).padStart(2, '0') : '-');
  const kv = (k, v) => `<div class="kv"><b>${k}</b><span>${esc(v)}</span></div>`;
  const maybe = (k, v) => (v || v === 0 ? kv(k, v) : '');
  const money = (n) => Number(n || 0).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function voucher(b, s) {
    const rooms = b.rooms || [], cur = esc(b.currency);
    const lines = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => '• ' + esc(x)).join('<br>');
    const pay = b.showPay && (Number(b.total) || Number(b.paid));
    return `<div class="v">
<div class="hd"><div class="co"><b>${esc(s.name)}</b>${[s.addr, s.tel && 'Tel : ' + s.tel, s.email && 'Email : ' + s.email, s.web && 'Web : ' + s.web].filter(Boolean).map(esc).join('<br>')}</div><div class="logo">${esc(s.logo)}</div></div>
<div class="ttl">RESERVATION VOUCHER &nbsp;–&nbsp; ${esc((b.type || 'New Booking').toUpperCase())}</div>
${b.hotel ? `<div class="hn"><b>Hotel Name</b><span>${esc(b.hotel)}</span></div>` : ''}
${b.tour ? `<div class="hn"><b>Tour / Activity</b><span>${esc(b.tour)}</span></div>` : ''}
<div class="info"><div>${kv('Tour No', b.tourNo)}${kv('Guest Name', b.guest)}${maybe('Phone / Email', b.contact)}${kv('Nationality', b.nationality)}${b.tour ? maybe('Tour Date', day(b.tourDate)) + maybe('Time', b.time) : ''}${b.hotel ? kv('Check In Date', day(b.checkin)) + kv('No of Nights', b.nights) : ''}</div>
<div>${kv('Date', day(b.date))}${kv('Voucher No', b.voucherNo)}${kv('Adults', count(b.adults))}${kv('Children', count(b.children))}${kv('Infants', count(b.infants))}</div></div>
${b.category ? `<div class="cat"><b>Room Category</b><i>${esc(b.category)}</i></div>` : ''}
${rooms.length ? `<table><tr><th>Room Type</th><th>No of Rooms</th><th>Basis</th><th>Currency</th><th>Room Rates</th></tr>${rooms.map((r) => `<tr>${['type', 'n', 'basis', 'cur', 'rate'].map((k) => `<td>${esc(r[k])}</td>`).join('')}</tr>`).join('')}</table>` : ''}
${pay ? `<table><tr><th>Total Price</th><th>Amount Paid</th><th>Balance</th><th>Payment</th></tr><tr><td>${cur} ${money(b.total)}</td><td>${cur} ${money(b.paid)}</td><td>${cur} ${money(b.total - b.paid)}</td><td>${esc(b.payment)}</td></tr></table>` : ''}
<div class="two"><div><div class="sec">Remarks / Special Requests</div><div class="rm">${esc(b.remarks)}</div></div>
<div class="sg">${kv('Avb Con By', b.avbBy)}${kv('Rate Con By', b.rateBy)}${kv('File Handler', b.fileHandler)}${kv('Reservation', b.reservation)}${s.emergency ? `<div class="pre">Emergency contact: ${esc(s.emergency)}</div>` : ''}${s.pay ? `<div class="pre">For payment inquiries, please contact:</div><div class="pre">${esc(s.pay)}</div>` : ''}</div></div>
${b.amend || b.type === 'Amendment' ? `<div class="sec">Amendment Remarks</div><div class="am">${esc(b.amend)}</div>` : '<br>'}
<div class="pt"><div class="r"><b>Payment Terms</b><div><b>${esc(b.payTerms)}</b></div></div><div class="r"><b>Other Instructions</b><div>${lines(b.otherInstr)}</div></div></div>
<div class="ft">${esc(s.foot)}</div></div>`;
  }
  window.V = { esc, day, money, voucher, MONTHS };
})();
