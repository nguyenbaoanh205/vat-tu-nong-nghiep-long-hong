/* Long Hồng – tương tác giao diện demo. Dữ liệu nằm ở data.js */
(function () {
  'use strict';
  const D = window.LH_DATA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const vnd = n => n.toLocaleString('vi-VN') + '₫';
  const byId = id => D.products.find(p => p.id === id);
  const catName = id => (D.cats.find(c => c.id === id) || {}).name || '';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const params = new URLSearchParams(location.search);
  const link = p => 'chi-tiet-san-pham.html?sp=' + encodeURIComponent(p.id);

  const thumb = (src, alt, tag = 'span', full) => src
    ? `<${tag} class="thumb"><img src="${full ? src : src.replace(/(\.\w+)$/, '-300x300$1')}" data-full="${src}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer" onerror="LHimg(this)"></${tag}>`
    : `<${tag} class="thumb no-img" role="img" aria-label="${esc(alt)}"></${tag}>`;
  const off = p => p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
  const card = p => `<article class="card">${p.old ? `<span class="off">-${off(p)}%</span>` : ''}${thumb(p.img, p.name, 'div')}
    <div class="in"><h3><a href="${link(p)}">${esc(p.name)}</a></h3>${p.note ? `<div class="note"><i class="bi bi-truck"></i>${esc(p.note)}</div>` : ''}
    <div class="buy"><div class="price">${p.old ? `<del>${vnd(p.old)}</del>` : ''}${vnd(p.price)}</div>
    <button class="add" data-add="${p.id}" aria-label="Thêm ${esc(p.name)} vào giỏ"><i class="bi bi-cart-plus"></i></button></div></div></article>`;

  /* ---- Giỏ hàng (lưu trên trình duyệt) ---- */
  let mem = [];
  const Cart = {
    get() { try { mem = JSON.parse(localStorage.getItem('lh_cart')) || []; } catch (e) { } return mem.filter(i => byId(i.id)); },
    set(v) { mem = v; try { localStorage.setItem('lh_cart', JSON.stringify(v)); } catch (e) { } badge(); },
    add(id, n) { const c = this.get(), f = c.find(i => i.id === id); f ? f.n += n : c.push({ id, n }); this.set(c); },
    total() { return this.get().reduce((s, i) => s + byId(i.id).price * i.n, 0); }
  };
  function badge() { const n = Cart.get().length; $$('[data-count]').forEach(e => e.textContent = n); }
  const minQty = p => /từ 100 cái/.test(p.note) ? 100 : 1;
  let tt;
  function toast(msg, cart) {
    const t = $('.toast'); t.innerHTML = `<i class="bi bi-check-circle-fill"></i><span>${esc(msg)}</span>${cart ? '<a href="gio-hang.html">Xem giỏ hàng</a>' : ''}`;
    t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'); if (!a) return;
    const p = byId(a.dataset.add), n = +a.dataset.qty || minQty(p);
    Cart.add(p.id, n); toast(`Đã thêm ${n > 1 ? n.toLocaleString('vi-VN') + ' cái ' : ''}${p.name}`, true);
  });
  badge();

  /* ---- Menu di động, danh mục ---- */
  const dr = $('.drawer'), burger = $('.burger');
  const drawer = on => { dr.classList.toggle('on', on); burger.setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : ''; (on ? $('button', dr) : burger).focus(); };
  burger.onclick = () => drawer(true);
  $$('[data-close]', dr).forEach(b => b.onclick = () => drawer(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (dr.classList.contains('on')) drawer(false); $('.suggest').hidden = true; cb.classList.remove('open'); } });
  const cb = $('.cats-btn'); $('button', cb).onclick = () => { const o = cb.classList.toggle('open'); $('button', cb).setAttribute('aria-expanded', o); };

  /* ---- Tìm kiếm có gợi ý ---- */
  const sf = $('.search'), si = $('input', sf), ss = $('select', sf), sg = $('.suggest');
  if (params.get('q')) si.value = params.get('q');
  const find = (q, dm) => { const w = plain(q).split(/\s+/).filter(Boolean); return D.products.filter(p => (!dm || p.cats.includes(dm)) && w.every(x => plain(p.name + ' ' + p.desc + ' ' + p.cats.map(catName).join(' ')).includes(x))); };
  si.addEventListener('input', () => {
    if (si.value.trim().length < 2) return void (sg.hidden = true);
    const r = find(si.value, ss.value).slice(0, 6);
    sg.innerHTML = r.length ? r.map(p => `<a href="${link(p)}">${thumb(p.img, '')}<span>${esc(p.name)}</span><b>${vnd(p.price)}</b></a>`).join('') : '<p>Không có sản phẩm khớp. Thử gõ ngắn hơn, ví dụ “kali” hoặc “bọc”.</p>';
    sg.hidden = false;
  });
  document.addEventListener('click', e => { if (!sf.contains(e.target)) sg.hidden = true; if (!cb.contains(e.target)) cb.classList.remove('open'); });

  /* ---- Trang chủ ---- */
  const fl = $('#finder-list');
  if (fl) $$('.needs button').forEach(b => b.onclick = () => {
    $$('.needs button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const id = b.dataset.need, r = D.products.filter(p => p.needs.includes(id)).sort((a, z) => (!!z.img && !!z.desc) - (!!a.img && !!a.desc));
    $('#finder-title').textContent = b.textContent.trim(); $('#finder-n').textContent = r.length + ' sản phẩm';
    $('#finder-all').href = 'danh-muc.html?nc=' + id;
    fl.innerHTML = r.slice(0, 4).map(p => `<li><a href="${link(p)}">${thumb(p.img, p.name)}<span><strong>${esc(p.name)}</strong><small>${esc(p.desc || p.note)}</small></span><b>${vnd(p.price)}</b></a></li>`).join('');
    if (innerWidth < 992) $('.finder').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  if (window.Swiper) {
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if ($('.promo .swiper')) new Swiper('.promo .swiper', { loop: true, autoplay: still ? false : { delay: 6000, pauseOnMouseEnter: true }, pagination: { el: '.promo .swiper-pagination', clickable: true }, a11y: { paginationBulletMessage: 'Xem banner {{index}}' } });
    $$('.rail').forEach(r => new Swiper($('.swiper', r), { slidesPerView: 2, breakpoints: { 700: { slidesPerView: 3 }, 1000: { slidesPerView: 4 } }, navigation: { prevEl: $('.pv', r), nextEl: $('.nx', r) }, a11y: { prevSlideMessage: 'Sản phẩm trước', nextSlideMessage: 'Sản phẩm sau' } }));
  }
  const bq = $('#bag-qty');
  if (bq) { const f = () => { const n = Math.max(0, parseInt(bq.value) || 0); $$('[data-bag]').forEach(t => t.textContent = vnd(n * t.dataset.bag)); $$('.bag-table [data-add]').forEach(b => { b.dataset.qty = Math.max(1, n); }); }; bq.oninput = f; f(); }
  const ft = $('#fert-tabs');
  if (ft) $$('button', ft).forEach(b => b.onclick = () => {
    $$('button', ft).forEach(x => x.setAttribute('aria-selected', x === b));
    $('#fert-grid').innerHTML = D.products.filter(p => p.cats.includes(b.dataset.cat) && p.img).slice(0, 8).map(card).join('');
  });

  /* ---- Danh mục sản phẩm ---- */
  const lg = $('#list');
  if (lg) {
    const st = { dm: params.get('dm') || '', nc: params.get('nc') || '', q: params.get('q') || '', gia: '', sale: params.has('sale'), ship: false, sort: 'moi', page: 1 }, PER = 12;
    // Trang đầu, trang cuối và các trang kề; chỗ bỏ qua hiện dấu …
    const pageNums = (c, n) => { const o = []; for (let i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - c) < 2) { if (o.length && i - o[o.length - 1] > 1) o.push(0); o.push(i); } return o; };
    const paint = scroll => {
      let r = st.q ? find(st.q, st.dm) : D.products.filter(p => !st.dm || p.cats.includes(st.dm));
      if (st.nc) r = r.filter(p => p.needs.includes(st.nc));
      if (st.sale) r = r.filter(p => p.old); if (st.ship) r = r.filter(p => /ship/i.test(p.note));
      if (st.gia) { const [a, b] = st.gia.split('-').map(Number); r = r.filter(p => p.price >= a && p.price < b); }
      if (st.sort === 'tang') r = [...r].sort((a, b) => a.price - b.price); if (st.sort === 'giam') r = [...r].sort((a, b) => b.price - a.price); if (st.sort === 'ten') r = [...r].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      const pages = Math.max(1, Math.ceil(r.length / PER)); st.page = Math.min(st.page, pages);
      const from = (st.page - 1) * PER, need = D.needs.find(n => n.id === st.nc);
      const title = st.q ? `Kết quả cho “${st.q}”` : need ? need.name : st.dm ? catName(st.dm) : 'Tất cả sản phẩm';
      $('#title').textContent = $('#crumb-cur').textContent = title; document.title = title + ' | Vật Tư Nông Nghiệp Long Hồng';
      $('#cnt').textContent = r.length ? `Hiển thị ${from + 1}–${Math.min(from + PER, r.length)} trong ${r.length} sản phẩm` : '';
      lg.hidden = !r.length; $('#none').hidden = !!r.length;
      lg.innerHTML = r.slice(from, from + PER).map(card).join('');
      $('#pager').innerHTML = pages < 2 ? '' : pageNums(st.page, pages).map(i => i ? `<button ${i === st.page ? 'aria-current="page"' : ''} data-p="${i}" aria-label="Trang ${i}">${i}</button>` : '<span>…</span>').join('');
      $$('[data-dm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dm === st.dm)); $$('[data-nc]').forEach(b => b.setAttribute('aria-pressed', b.dataset.nc === st.nc));
      if (scroll) $('.page').scrollIntoView();
    };
    const go = (k, v) => { st[k] = v; st.page = 1; paint(); };
    $$('[data-dm]').forEach(b => b.onclick = () => { st.q = ''; st.nc = ''; go('dm', b.dataset.dm); $('.side').classList.remove('open'); });
    $$('[data-nc]').forEach(b => b.onclick = () => { st.dm = ''; st.q = ''; go('nc', st.nc === b.dataset.nc ? '' : b.dataset.nc); $('.side').classList.remove('open'); });
    $$('[name=gia]').forEach(b => b.onchange = () => go('gia', b.value));
    $('#sale').checked = st.sale; $('#sale').onchange = e => go('sale', e.target.checked); $('#ship').onchange = e => go('ship', e.target.checked);
    $('#sort').onchange = e => go('sort', e.target.value);
    $('#pager').onclick = e => { const b = e.target.closest('button'); if (b) { st.page = +b.dataset.p; paint(true); } };
    $('#reset').onclick = () => { Object.assign(st, { dm: '', nc: '', q: '', gia: '', sale: false, ship: false }); $('[name=gia][value=""]').checked = true; $('#sale').checked = $('#ship').checked = false; si.value = ''; paint(); };
    $('.filter-btn').onclick = () => $('.side').classList.toggle('open');
    paint();
  }

  /* ---- Tăng giảm số lượng dùng chung ---- */
  document.addEventListener('click', e => { const b = e.target.closest('.qty button'); if (!b) return; const i = $('input', b.parentNode); i.value = Math.max(1, (parseInt(i.value) || 1) + +b.dataset.d * (+i.step || 1)); i.dispatchEvent(new Event('change', { bubbles: true })); });

  /* ---- Tab ---- */
  $$('.tabbox').forEach(t => $$('[role=tab]', t).forEach(b => b.onclick = () => { $$('[role=tab]', t).forEach(x => { x.setAttribute('aria-selected', x === b); document.getElementById(x.getAttribute('aria-controls')).hidden = x !== b; }); }));

  /* ---- Chi tiết sản phẩm ---- */
  const pd = $('#pd');
  if (pd) {
    const p = byId(params.get('sp')) || byId(pd.dataset.id), q = $('#qty'), m = minQty(p);
    if (p.id !== pd.dataset.id) {
      const c = p.cats[0]; document.title = p.name + ' | Vật Tư Nông Nghiệp Long Hồng';
      $('#pd-name').textContent = $('#crumb-cur').textContent = p.name;
      const cl = $('#crumb-cat'); cl.textContent = catName(c); cl.href = 'danh-muc.html?dm=' + c;
      $('#pd-pic').innerHTML = thumb(p.img, p.name, 'span', true); if (p.img) $('#pd-pic').href = p.img; else { $('#pd-pic').removeAttribute('href'); $('#pd-pic').classList.remove('glightbox'); $('.zoom').hidden = true; }
      $('#pd-price').innerHTML = `<b>${vnd(p.price)}</b>` + (p.old ? `<del>${vnd(p.old)}</del><span>-${off(p)}%</span>` : '');
      $('#pd-short').textContent = p.desc || 'Gọi 0935 353 479 để được tư vấn cách dùng phù hợp với loại cây và giai đoạn của vườn.';
      $('#pd-ship span').textContent = p.note ? p.note : 'Giao hàng toàn quốc, phí ship báo khi xác nhận đơn';
      $('#pd-cats').innerHTML = p.cats.map(x => `<a href="danh-muc.html?dm=${x}">${catName(x)}</a>`).join(', ');
      const ns = D.needs.filter(n => p.needs.includes(n.id)); $('#pd-need').parentNode.hidden = !ns.length; $('#pd-need').innerHTML = ns.map(n => `<a href="danh-muc.html?nc=${n.id}">${n.name}</a>`).join(', ');
      $('#t-mota .body').innerHTML = `<p>${esc(p.desc || 'Mô tả chi tiết của sản phẩm đang được cập nhật.')}</p>`;
      $('#pd-warn').hidden = p.cats.includes('bao-boc') || p.cats.includes('vat-tu');
      $('#rel').innerHTML = D.products.filter(x => x.id !== p.id && x.img && x.cats.includes(c)).slice(0, 4).map(card).join('');
    }
    q.value = m; q.step = m;
    const n = () => Math.max(1, parseInt(q.value) || 1);
    $('#pd-add').onclick = () => { Cart.add(p.id, n()); toast(`Đã thêm ${p.name}`, true); };
    $('#pd-buy').onclick = () => { Cart.add(p.id, n()); location.href = 'thanh-toan.html'; };
    if (window.GLightbox) GLightbox({ selector: '.glightbox' });
    const stars = $$('.stars button'); stars.forEach((b, i) => b.onclick = () => stars.forEach((x, k) => { x.classList.toggle('on', k <= i); x.setAttribute('aria-pressed', k === i); }));
    $('#rv').onsubmit = e => { e.preventDefault(); e.target.reset(); stars.forEach(x => x.classList.remove('on')); toast('Đã gửi đánh giá, chờ cửa hàng duyệt'); };
  }

  /* ---- Bài viết ---- */
  const ng = $('#news');
  if (ng) { const c = $$('#news-tabs button'); c.forEach(b => b.onclick = () => { c.forEach(x => x.setAttribute('aria-selected', x === b)); $$('[data-tag]', ng).forEach(a => a.hidden = b.dataset.t && a.dataset.tag !== b.dataset.t); }); }
  const ar = $('#art');
  if (ar) {
    const a = D.news.find(n => n.id === params.get('bai'));
    if (a && a.id !== ar.dataset.id) {
      document.title = a.title + ' | Vật Tư Nông Nghiệp Long Hồng';
      $('#a-title').textContent = $('#crumb-cur').textContent = a.title; $('#a-tag').textContent = a.tag; $('#a-date').textContent = a.date;
      $('#a-cover').innerHTML = `<img src="${a.img}" data-full="${a.img}" alt="${esc(a.title)}" referrerpolicy="no-referrer" onerror="LHimg(this)">`;
      $('#a-body').innerHTML = `<p><strong>${esc(a.sum)}</strong></p>` + a.body.map(x => `<p>${esc(x)}</p>`).join('') + `<p><a href="${a.link}" target="_blank" rel="noopener">Đọc bài đầy đủ trên website hiện tại</a></p>`;
    }
    $$('#a-more [data-id]').forEach(x => { if (x.dataset.id === (a ? a.id : ar.dataset.id)) x.hidden = true; });
    $('#copy').onclick = () => { const ok = () => toast('Đã chép liên kết bài viết'); navigator.clipboard ? navigator.clipboard.writeText(location.href).then(ok, () => toast('Trình duyệt chưa cho chép, hãy chép từ thanh địa chỉ')) : toast('Hãy chép liên kết từ thanh địa chỉ'); };
    $('#fb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(location.href);
  }

  /* ---- Giỏ hàng ---- */
  const cl = $('#cart-list');
  if (cl) {
    const draw = () => {
      const c = Cart.get(); $('#cart-full').hidden = !c.length; $('#cart-empty').hidden = !!c.length;
      cl.innerHTML = c.map(i => { const p = byId(i.id), m = minQty(p); return `<div class="c-row" data-id="${p.id}"><a href="${link(p)}" tabindex="-1">${thumb(p.img, p.name)}</a><div><h3><a href="${link(p)}">${esc(p.name)}</a></h3>${vnd(p.price)}${p.note ? `<br><small>${esc(p.note)}</small>` : ''}</div><div class="qty"><button data-d="-1" aria-label="Bớt">−</button><input type="number" min="1" step="${m}" value="${i.n}" aria-label="Số lượng ${esc(p.name)}"><button data-d="1" aria-label="Thêm">+</button></div><div class="sum">${vnd(p.price * i.n)}</div><button class="del" aria-label="Xóa ${esc(p.name)}"><i class="bi bi-trash3"></i></button></div>`; }).join('');
      $$('[data-total]').forEach(e => e.textContent = vnd(Cart.total()));
    };
    cl.addEventListener('change', e => { const id = e.target.closest('.c-row').dataset.id, c = Cart.get(); c.find(i => i.id === id).n = Math.max(1, parseInt(e.target.value) || 1); Cart.set(c); draw(); });
    cl.addEventListener('click', e => { const b = e.target.closest('.del'); if (!b) return; Cart.set(Cart.get().filter(i => i.id !== b.closest('.c-row').dataset.id)); draw(); toast('Đã xóa khỏi giỏ hàng'); });
    draw();
  }

  /* ---- Thanh toán ---- */
  const co = $('#checkout');
  if (co) {
    const c = Cart.get(); $('#co-full').hidden = !c.length; $('#co-empty').hidden = !!c.length;
    const items = () => Cart.get().map(i => { const p = byId(i.id); return `<div class="it">${thumb(p.img, '')}<span>${esc(p.name)}<br><small>Số lượng ${i.n.toLocaleString('vi-VN')}</small></span><b>${vnd(p.price * i.n)}</b></div>`; }).join('');
    $('#co-items').innerHTML = items(); $$('[data-total]').forEach(e => e.textContent = vnd(Cart.total()));
    $$('[name=pay]').forEach(r => r.onchange = () => $('#bank').hidden = $('[name=pay]:checked').value !== 'ck');
    const rule = { ten: v => v.trim().length > 1 || 'Nhập họ tên người nhận', dt: v => /^(0|\+84)\d{9}$/.test(v.replace(/[\s.]/g, '')) || 'Nhập số điện thoại 10 số, ví dụ 0912 345 678', tinh: v => v.trim() !== '' || 'Nhập tỉnh hoặc thành phố', dc: v => v.trim().length > 4 || 'Nhập số nhà, thôn/đường, xã/phường' };
    const check = i => { const r = rule[i.name](i.value), x = $('#e-' + i.name); i.setAttribute('aria-invalid', r !== true); x.hidden = r === true; x.textContent = r === true ? '' : r; return r === true; };
    Object.keys(rule).forEach(k => co[k].addEventListener('blur', () => co[k].value && check(co[k])));
    co.onsubmit = e => {
      e.preventDefault(); const bad = Object.keys(rule).filter(k => !check(co[k])); if (bad.length) return co[bad[0]].focus();
      const ck = co.pay.value === 'ck';
      $('#d-name').textContent = co.ten.value.trim(); $('#d-phone').textContent = co.dt.value.trim(); $('#d-addr').textContent = co.dc.value.trim() + ', ' + co.tinh.value.trim(); $('#d-pay').textContent = ck ? 'Chuyển khoản ngân hàng' : 'Thanh toán khi nhận hàng'; $('#d-bank').hidden = !ck;
      $('#d-items').innerHTML = items(); Cart.set([]);
      $('#co-full').hidden = true; $('#co-done').hidden = false; $$('.steps li').forEach(l => l.classList.add('on')); scrollTo({ top: 0, behavior: 'instant' }); $('#co-done h2').focus({ preventScroll: true });
    };
  }
})();
