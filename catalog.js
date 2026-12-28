(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const rub = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
  const CATS = { flat: 'Квартиры', new: 'Новостройки', house: 'Дома', land: 'Участки', com: 'Коммерция', rent: 'Аренда' };
  let all = [], map = null, markersLayer = null;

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
  const NEON = '#ff2d2d';
  const DISTRICTS = {
    'Центральный район': [[47.108, 37.528], [47.108, 37.562], [47.086, 37.562], [47.086, 37.528]],
    'Ильичёвский район': [[47.138, 37.532], [47.138, 37.592], [47.108, 37.592], [47.108, 37.532]],
    'Левобережный район': [[47.086, 37.488], [47.086, 37.528], [47.052, 37.528], [47.052, 37.488]],
    'Жовтневый район': [[47.108, 37.562], [47.108, 37.625], [47.086, 37.625], [47.086, 37.562]]
  };
  const districtEls = {};
  let lastSelectedDistrict = '';

  function styleDistricts() {
    const selected = $('district')?.value || '';
    Object.entries(districtEls).forEach(([name, els]) => {
      const active = selected === name;
      els.glow.setStyle({ opacity: active ? 0.35 : 0 });
      els.line.setStyle(active
        ? { color: NEON, weight: 3, opacity: 1, fillColor: NEON, fillOpacity: 0.08 }
        : { color: '#9aa0a6', weight: 1.5, opacity: 0.5, fillColor: '#9aa0a6', fillOpacity: 0.04 });
    });
  }

  function drawMap() {
    if (!map || !markersLayer) return;
    styleDistricts();
    markersLayer.clearLayers();
    shown.filter(o => o.lat && o.lng).forEach(o => {
      const mark = L.circleMarker([o.lat, o.lng], { radius: 8, color: '#ffffff', weight: 2, fillColor: '#f26a1c', fillOpacity: 1 });
      mark.bindPopup(`<b>${esc(o.title)}</b><br>${rub(o.price)}${o.deal === 'rent' ? ' / мес' : ''}<br>${esc(o.address)}`);
      mark.on('click', () => open_(o));
      mark.addTo(markersLayer);
    });
    const selected = $('district')?.value || '';
    if (selected !== lastSelectedDistrict) {
      lastSelectedDistrict = selected;
      if (selected && districtEls[selected]) {
        map.flyToBounds(districtEls[selected].line.getBounds(), { padding: [40, 40], duration: 0.8 });
      } else {
        map.flyTo([47.097, 37.543], 12, { duration: 0.8 });
      }
    }
  }

  function startMap() {
    if (!$('map') || !window.L) return;
    map = L.map('map', { scrollWheelZoom: true }).setView([47.097, 37.543], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);
    Object.entries(DISTRICTS).forEach(([name, latlngs]) => {
      const glow = L.polygon(latlngs, { color: NEON, weight: 12, opacity: 0, fillOpacity: 0, interactive: false }).addTo(map);
      const line = L.polygon(latlngs, { color: '#9aa0a6', weight: 1.5, opacity: 0.5, fillColor: '#9aa0a6', fillOpacity: 0.04 }).addTo(map);
      districtEls[name] = { glow, line };
    });
    drawMap();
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
      if (map) { map.invalidateSize(); setTimeout(() => map.invalidateSize(), 300); }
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
