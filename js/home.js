(() => {
  const mapEl = document.getElementById('mapBox');
  if (!mapEl) return;

  // Map init
  const map = L.map('mapBox', { zoomControl: true });
  map.setView([55.751244, 37.618423], 4);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  if (window.L?.Control?.Geocoder) {
    L.Control.geocoder({ defaultMarkGeocode: true }).addTo(map);
  }

  let markers = [];
  let orgs = [];

  const orgList = document.getElementById('orgList');
  const orgCount = document.getElementById('orgCount');

  const filterQ = document.getElementById('filterQ');
  const filterCity = document.getElementById('filterCity');
  const filterCategory = document.getElementById('filterCategory');
  const filterFav = document.getElementById('filterFav');
  const btnApply = document.getElementById('btnApply');

  // Local favorites (demo)
  const favKey = 'pp_favs_v1';
  const loadFav = () => new Set(JSON.parse(localStorage.getItem(favKey) || '[]'));
  const saveFav = (set) => localStorage.setItem(favKey, JSON.stringify([...set]));
  let favSet = loadFav();

  const clearMarkers = () => {
    markers.forEach(m => m.remove());
    markers = [];
  };

  const makeBadge = (txt) => `<span class="badge text-bg-light border ms-2">${txt}</span>`;

  const renderList = (items) => {
    if (!orgList) return;
    orgList.innerHTML = '';
    orgCount && (orgCount.textContent = String(items.length));

    items.forEach(o => {
      const card = document.createElement('div');
      card.className = 'card border-0 shadow-sm pp-orgcard';

      const favOn = favSet.has(o.id);
      card.innerHTML = `
        <div class="card-body">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div>
              <div class="fw-semibold">${o.name || 'Организация'}</div>
              <div class="text-muted small mt-1">
                ${o.city ? makeBadge(o.city) : ''} ${o.category ? makeBadge(o.category) : ''}
              </div>
              <div class="small mt-3">${o.description || ''}</div>
              <div class="small text-muted mt-2">
                ${o.site ? `<a href="${o.site}" target="_blank" rel="noopener">Сайт</a>` : ''}
                ${o.phone ? ` · ${o.phone}` : ''}
              </div>
            </div>
            <button class="btn btn-sm ${favOn ? 'btn-warning' : 'btn-outline-warning'}" data-fav="${o.id}">
              ${favOn ? '★' : '☆'}
            </button>
          </div>
        </div>
      `;
      orgList.appendChild(card);
    });

    orgList.querySelectorAll('button[data-fav]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-fav');
        if (!id) return;
        if (favSet.has(id)) favSet.delete(id); else favSet.add(id);
        saveFav(favSet);
        applyFilters();
      });
    });
  };

  const renderMap = (items) => {
    clearMarkers();
    items.forEach(o => {
      if (!o.lat || !o.lng) return;
      const m = L.marker([o.lat, o.lng]).addTo(map);
      m.bindPopup(`
        <div style="min-width:220px">
          <div class="fw-semibold">${o.name}</div>
          <div class="small text-muted">${o.city || ''}</div>
          <div class="small mt-2">${o.description || ''}</div>
          ${o.site ? `<div class="small mt-2"><a href="${o.site}" target="_blank" rel="noopener">Открыть сайт</a></div>` : ''}
        </div>
      `);
      markers.push(m);
    });
  };

  const fillSelect = (el, values, allLabel) => {
    if (!el) return;
    el.innerHTML = '';
    const optAll = document.createElement('option');
    optAll.value = '';
    optAll.textContent = allLabel;
    el.appendChild(optAll);
    values.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      el.appendChild(opt);
    });
  };

  const normalize = (s) => (s || '').toString().toLowerCase();

  const applyFilters = () => {
    const q = normalize(filterQ?.value);
    const city = filterCity?.value || '';
    const cat = filterCategory?.value || '';
    const onlyFav = !!filterFav?.checked;

    let items = orgs.slice();

    if (q) {
      items = items.filter(o =>
        normalize(o.name).includes(q) ||
        normalize(o.description).includes(q) ||
        normalize(o.category).includes(q) ||
        normalize(o.city).includes(q)
      );
    }
    if (city) items = items.filter(o => o.city === city);
    if (cat) items = items.filter(o => o.category === cat);
    if (onlyFav) items = items.filter(o => favSet.has(o.id));

    renderList(items);
    renderMap(items);
  };

  const init = async () => {
    try {
      const res = await fetch('data/organizations.json', { cache: 'no-store' });
      orgs = await res.json();
    } catch (e) {
      console.error(e);
      orgs = [];
    }

    // fill selects
    const cities = [...new Set(orgs.map(o => o.city).filter(Boolean))].sort();
    const cats = [...new Set(orgs.map(o => o.category).filter(Boolean))].sort();
    fillSelect(filterCity, cities, 'Все города');
    fillSelect(filterCategory, cats, 'Все категории');

    btnApply && btnApply.addEventListener('click', applyFilters);
    [filterQ, filterCity, filterCategory, filterFav].forEach(el => {
      el && el.addEventListener('change', applyFilters);
      el && el.addEventListener('keyup', (e) => { if (e.key === 'Enter') applyFilters(); });
    });

    applyFilters();
  };

  init();
})();