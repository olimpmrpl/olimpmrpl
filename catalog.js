(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const rub = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
  const CATS = { flat: 'Квартиры', new: 'Новостройки', house: 'Дома', land: 'Участки', com: 'Коммерция', rent: 'Аренда' };
  let all = [], map, layer;

  const dname = d => {
    const s = String(d || '').trim();
    if (!s) return '';
    const base = s.replace(/\s+района?$/i, '').trim();
    const known = { 'центральный': 'Центральный', 'ильичевский': 'Ильичёвский', 'ильичёвский': 'Ильичёвский', 'левобережный': 'Левобережный', 'приморский': 'Приморский', 'жовтневый': 'Жовтневый' };
    return (known[base.toLowerCase()] || base) + ' район';
  };

  function card(o) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'obj';
    const sample = /^Пример/.test(o.description || '');
    const per = o.area && o.deal !== 'rent' ? Math.round(o.price / o.area).toLocaleString('ru-RU') + ' ₽/м²' : '';
    const bits = [];
    if (o.rooms) bits.push(o.rooms >= 4 ? '4+ комн.' : o.rooms + '-комн.');
    if (o.area) bits.push(o.area + ' м²');
    if (o.floor && o.floors) bits.push(o.floor + '/' + o.floors + ' эт.');
    else if (o.floor) bits.push(o.floor + ' эт.');
    if (per) bits.push(per);
    const meta = bits.join(' · ');
    b.innerHTML = `<span class="pic">${esc(CATS[o.category] || '')}</span><span class="info">${sample ? '<span class="tag">Пример объекта</span>' : ''}
      <strong>${rub(o.price)}${o.deal === 'rent' ? ' / мес' : ''}</strong>
      ${meta ? `<span class="meta">${esc(meta)}</span>` : ''}
      <b>${esc(o.title)}</b><small>${esc(o.address)}</small></span>`;
    if (o.images?.[0]) {
      const pic = b.querySelector('.pic');
      pic.textContent = '';
      pic.style.backgroundImage = `url("${encodeURI(o.images[0])}")`;
    }
    b.onclick = () => open_(o);
    return b;
  }

  function open_(o) {
    const d = $('dlg');
    if (!d) { location.href = 'catalog.html#' + (o.deal === 'rent' ? 'rent' : o.category); return; }
    const bits = [];
    if (o.rooms) bits.push(o.rooms >= 4 ? '4+ комн.' : o.rooms + '-комн.');
    if (o.area) bits.push(o.area + ' м²');
    if (o.floor && o.floors) bits.push(o.floor + '/' + o.floors + ' эт.');
    if (o.district) bits.push(o.district);
    if (o.area && o.deal !== 'rent') bits.push(Math.round(o.price / o.area).toLocaleString('ru-RU') + ' ₽/м²');
    d.innerHTML = (o.images || []).map(i => `<img src="${esc(i)}" alt="">`).join('') +
      `<h2>${esc(o.title)}</h2>
      <h3>${rub(o.price)}${o.deal === 'rent' ? ' / мес' : ''}</h3>
      ${bits.length ? `<p class="meta">${esc(bits.join(' · '))}</p>` : ''}
      <p>${esc(o.address)}</p>
      <p>${esc(o.description)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">
        <a class="btn btn-orange" href="tel:+79491239780">Позвонить</a>
        <a class="btn" href="https://t.me/olimp_mrpl" target="_blank" rel="noopener">Telegram</a>
        <button type="button" class="btn" id="dlgClose">Закрыть</button>
      </div>`;
    d.querySelector('#dlgClose').onclick = () => d.close();
    d.showModal();
  }

  let shown = [];
  function drawMap() {
    const box = $('map');
    if (!box || !box.offsetWidth) return;
    const pts = shown.filter(o => o.lat && o.lng);
    if (!window.YANDEX_KEY) {
      if (!pts.length) {
        box.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:var(--muted);padding:24px;text-align:center">Нет объектов с координатами для карты</div>';
        return;
      }
      const marks = pts.slice(0, 90).map(o => `${o.lng},${o.lat},pm2orm`).join('~');
      box.innerHTML = `<iframe title="Яндекс Карта объектов" loading="lazy" src="https://yandex.ru/map-widget/v1/?ll=${pts[0].lng},${pts[0].lat}&z=12&pt=${marks}"></iframe>`;
      return;
    }
    if (!map) return;
    map.container.fitToViewport();
    layer.removeAll();
    layer.add(pts.map(o => {
      const mark = new ymaps.Placemark([o.lat, o.lng], { iconContent: (o.price / 1e6 >= 1 ? +(o.price / 1e6).toFixed(2) + ' млн' : Math.round(o.price / 1000) + ' тыс') },
        { preset: 'islands#orangeStretchyIcon' });
      mark.events.add('click', () => open_(o));
      return mark;
    }));
    if (pts.length) map.setBounds(layer.getBounds(), { checkZoomRange: true, zoomMargin: 40 }).then(() => { if (map.getZoom() > 16) map.setZoom(16); });
  }

  function startMap() {
    if (!$('map') || !window.YANDEX_KEY) return;
    const s = document.createElement('script');
    s.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU&apikey=' + encodeURIComponent(window.YANDEX_KEY);
    s.onload = () => ymaps.ready(() => {
      map = new ymaps.Map('map', { center: [47.097, 37.543], zoom: 12, controls: ['zoomControl', 'fullscreenControl'] });
      layer = new ymaps.Clusterer({ preset: 'islands#orangeClusterIcons' });
      map.geoObjects.add(layer);
      drawMap();
    });
    s.onerror = () => { $('map').textContent = 'Карта не загрузилась. Проверьте ключ в config.js.'; };
    document.head.append(s);
  }

  function draw() {
    if (!$('list')) {
      const box = $('featured');
      if (box) box.replaceChildren(...all.filter(o => o.deal === 'sale').slice(0, 6).map(card));
      return;
    }
    const hash = location.hash.slice(1);
    const cat = CATS[hash] ? hash : 'flat';
    const noRooms = cat === 'land' || cat === 'com';
    const roomsLabel = $('rooms')?.closest('label');
    if (roomsLabel) roomsLabel.hidden = noRooms;
    const r = noRooms ? 0 : +($('rooms')?.value || 0);
    const d = $('district')?.value || '';
    const q = ($('q')?.value || '').trim().toLowerCase();
    const min = +($('min')?.value || 0);
    const max = +($('max')?.value || 0) || Infinity;
    const area = +($('area')?.value || 0);
    const s = +($('sort')?.value || 0);
    shown = all.filter(o => {
      if (cat === 'rent') return o.deal === 'rent';
      if (o.deal === 'rent') return false;
      if (cat === 'new') return o.category === 'new' || (o.category === 'flat' && /новострой/i.test(o.description || ''));
      return o.category === cat;
    }).filter(o =>
      (!r || (r === 4 ? o.rooms >= 4 : +o.rooms === r)) &&
      (!d || dname(o.district) === d) &&
      o.price >= min && o.price <= max &&
      (!area || o.area >= area) &&
      (String(o.address) + ' ' + String(o.title) + ' ' + String(o.district)).toLowerCase().includes(q)
    );
    if (s) shown.sort((a, b) => (a.price - b.price) * s);
    if ($('catTitle')) $('catTitle').textContent = CATS[cat] + ': ' + shown.length;
    if ($('tabs')) $('tabs').innerHTML = Object.entries(CATS).map(([k, v]) => `<a href="#${k}" class="${k === cat ? 'on' : ''}">${v}</a>`).join('');
    $('list').replaceChildren(...shown.map(card));
    if (!shown.length) {
      const empty = document.createElement('p');
      empty.style.cssText = 'color:var(--muted);padding:24px 0;grid-column:1/-1';
      empty.textContent = 'Ничего не нашлось. Сбросьте фильтры или позвоните нам: +7 (949) 123-97-80';
      $('list').append(empty);
    }
    drawMap();
  }

  if ($('filters')) {
    $('filters').addEventListener('input', draw);
    $('filters').addEventListener('submit', e => e.preventDefault());
    $('filters').addEventListener('reset', () => setTimeout(draw));
    $('fBtn').onclick = () => $('filters').classList.toggle('open');
    $('mBtn').onclick = () => {
      const on = document.querySelector('.split').classList.toggle('show-map');
      $('mBtn').textContent = on ? 'Списком' : 'На карте';
      drawMap();
    };
  }
  startMap();
  const load = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
  load('feed.php').catch(() => load('objects.json')).then(data => {
    all = data;
    if ($('district')) {
      const districtList = [...new Set(['Центральный район', 'Ильичёвский район', 'Левобережный район', 'Жовтневый район', ...all.map(o => dname(o.district)).filter(Boolean)])].sort();
      $('district').innerHTML = '<option value="">Все районы</option>' + districtList.map(x => `<option>${esc(x)}</option>`).join('');
      addEventListener('hashchange', draw);
    }
    draw();
  }).catch(() => { ($('list') || $('featured')).textContent = 'Объекты не загрузились. Позвоните нам.'; });
})();
