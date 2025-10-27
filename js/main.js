// Enhanced WebGIS Pekanbaru - Main JavaScript

// Initialize map
const map = L.map('map', {
  zoomControl: false,
  attributionControl: false
}).setView([0.4475, 101.4565], 11);

// Add zoom control in bottom right
L.control.zoom({position: 'bottomright'}).addTo(map);

// Basemaps with enhanced options
const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap',
  maxZoom: 19
}).addTo(map);

const esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Esri',
  maxZoom: 19
});

const carto = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
  attribution: 'CartoDB',
  maxZoom: 19
});

const dark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
  attribution: 'CartoDB Dark',
  maxZoom: 19
});

const baseMaps = { 
  "OpenStreetMap": osm, 
  "Esri Satellite": esri, 
  "Carto Light": carto,
  "Dark Mode": dark
};

L.control.layers(baseMaps, null, {position: 'topright'}).addTo(map);

// Global variables
let geoLayer = null;
let heat = null;
let labelLayer = null;
let geojsonData = null;
let showChoropleth = true;
let showHeatmap = true;
let showLabels = true;
let showBorders = true;

// Color scheme for density
function getColor(d) {
  return d > 20000 ? '#800026' : 
         d > 10000 ? '#BD0026' : 
         d > 5000 ? '#E31A1C' : 
         d > 2500 ? '#FC4E2A' : 
         d > 1000 ? '#FD8D3C' : 
         d > 500 ? '#FEB24C' : '#FFEDA0';
}

// Style function for polygons
function style(feature) {
  return {
    fillColor: getColor(feature.properties.Kepadatan_jiwa_per_km2),
    weight: showBorders ? 2 : 0,
    opacity: showBorders ? 1 : 0,
    color: '#333',
    dashArray: '',
    fillOpacity: showChoropleth ? 0.7 : 0
  };
}

// Highlight feature on hover
function highlightFeature(e) {
  const layer = e.target;
  layer.setStyle({
    weight: 4,
    color: '#667eea',
    dashArray: '',
    fillOpacity: 0.8
  });
  layer.bringToFront();
  
  // Update info panel
  updateInfoPanel(layer.feature.properties);
}

// Reset highlight
function resetHighlight(e) {
  if (geoLayer) {
    geoLayer.resetStyle(e.target);
  }
}

// Zoom to feature
function zoomToFeature(e) {
  map.fitBounds(e.target.getBounds(), {
    padding: [50, 50]
  });
}

// On each feature
function onEachFeature(feature, layer) {
  const p = feature.properties;
  const name = p.NAMOBJ || p.nama || p.NAME || 'Unknown';
  const pop = p._pop_value || p.Penduduk || 0;
  const area = p.Luas_km2 || 0;
  const density = p.Kepadatan_jiwa_per_km2 || 0;
  
  // Create custom popup
  const popupContent = `
    <div class="popup-header">
      ${name}
    </div>
    <div class="popup-body">
      <div class="popup-row">
        <span class="popup-label"><i class="fas fa-users"></i> Penduduk</span>
        <span class="popup-value">${pop.toLocaleString('id-ID')}</span>
      </div>
      <div class="popup-row">
        <span class="popup-label"><i class="fas fa-map-marked-alt"></i> Luas</span>
        <span class="popup-value">${Number(area).toFixed(2)} km²</span>
      </div>
      <div class="popup-row">
        <span class="popup-label"><i class="fas fa-compress-arrows-alt"></i> Kepadatan</span>
        <span class="popup-value">${density.toLocaleString('id-ID')} jiwa/km²</span>
      </div>
    </div>
  `;
  
  layer.bindPopup(popupContent, {
    maxWidth: 300,
    className: 'custom-popup'
  });
  
  layer.on({
    mouseover: highlightFeature,
    mouseout: resetHighlight,
    click: zoomToFeature
  });
}

// Update info panel
function updateInfoPanel(properties) {
  const panel = document.getElementById('infoPanel');
  const content = document.getElementById('infoPanelContent');
  
  const name = properties.NAMOBJ || properties.nama || properties.NAME || 'Unknown';
  const pop = properties._pop_value || properties.Penduduk || 0;
  const area = properties.Luas_km2 || 0;
  const density = properties.Kepadatan_jiwa_per_km2 || 0;
  
  content.innerHTML = `
    <div class="stat-card">
      <div class="stat-card-title">Kecamatan</div>
      <div class="stat-card-value">${name}</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-title">Jumlah Penduduk</div>
      <div class="stat-card-value">${pop.toLocaleString('id-ID')}</div>
      <div class="stat-card-subtitle">jiwa</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-title">Luas Wilayah</div>
      <div class="stat-card-value">${Number(area).toFixed(2)}</div>
      <div class="stat-card-subtitle">kilometer persegi</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-title">Kepadatan Penduduk</div>
      <div class="stat-card-value">${density.toLocaleString('id-ID')}</div>
      <div class="stat-card-subtitle">jiwa per km²</div>
    </div>
  `;
  
  panel.style.display = 'block';
}

// Load GeoJSON data
fetch('data/ADMINISTRASIKECAMATAN_AR_50K.geojson')
  .then(r => r.json())
  .then(data => {
    geojsonData = data;
    
    // Calculate density from existing population and area data
    data.features.forEach(f => {
      const props = f.properties;
      
      // Ambil nilai populasi dari berbagai kemungkinan nama atribut
      const pop = props._pop_value || props.Penduduk || props.POPULATION || props.population || 0;
      
      // MODIFIKASI: Ambil nilai luas wilayah dengan prioritas Luaswlyh
      let area = props.Luaswlyh || props.Luas_km2 || props.SHAPE_Area || props.AREA_KM2 || props.area || 0;
      
      // Jika area dalam meter persegi (nilai sangat besar), konversi ke km²
      if (area > 1000000) {
        area = area / 1000000;
      }
      
      // Pastikan area valid (tidak nol atau negatif)
      if (area <= 0) {
        // Hitung area dari geometri jika tersedia
        if (f.geometry && f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon') {
          try {
            const areaM2 = turf.area(f);
            area = areaM2 / 1000000; // konversi m² ke km²
          } catch (e) {
            console.warn(`Tidak dapat menghitung area untuk ${props.NAMOBJ || 'Unknown'}`);
            area = 1; // default fallback
          }
        } else {
          area = 1; // default fallback
        }
      }
      
      // Calculate density (jiwa per km²)
      const density = area > 0 ? pop / area : 0;
      
      // Store calculated values
      f.properties._pop_value = pop;
      f.properties.Luas_km2 = parseFloat(area.toFixed(2));
      f.properties.Kepadatan_jiwa_per_km2 = Math.round(density);
      
      // Log untuk debugging (opsional, bisa dihapus di production)
      console.log(`${props.NAMOBJ || 'Unknown'}: Pop=${pop}, Area=${area.toFixed(2)} km², Density=${Math.round(density)} jiwa/km²`);
    });
    
    // Populate dropdown
    const names = new Set();
    data.features.forEach(f => {
      const n = f.properties.NAMOBJ || f.properties.nama || f.properties.NAME || 'Unknown';
      names.add(n);
    });
    
    const sel = document.getElementById('kecSelect');
    Array.from(names).sort().forEach(n => {
      const o = document.createElement('option');
      o.value = n;
      o.textContent = n;
      sel.appendChild(o);
    });
    
    // Calculate and display statistics
    calculateStats(data);
    
    // Render map
    renderAll(data);
    
    // Hide loading
    document.getElementById('loading').style.opacity = '0';
    setTimeout(() => {
      document.getElementById('loading').style.display = 'none';
    }, 300);
  })
  .catch(e => {
    console.error(e);
    alert('Gagal memuat data GeoJSON. Pastikan file data/ADMINISTRASIKECAMATAN_AR_50K.geojson ada.');
    document.getElementById('loading').style.display = 'none';
  });

// Calculate statistics
function calculateStats(data) {
  const features = data.features;
  const totalKec = features.length;
  let totalPop = 0;
  let totalDensity = 0;
  let totalArea = 0;
  
  features.forEach(f => {
    totalPop += f.properties._pop_value || f.properties.Penduduk || 0;
    totalDensity += f.properties.Kepadatan_jiwa_per_km2 || 0;
    totalArea += f.properties.Luas_km2 || 0;
  });
  
  const avgDensity = Math.round(totalDensity / totalKec);
  
  document.getElementById('totalKec').textContent = totalKec;
  document.getElementById('totalPop').textContent = totalPop.toLocaleString('id-ID');
  document.getElementById('avgDensity').textContent = avgDensity.toLocaleString('id-ID');
  
  // Log total area untuk verifikasi
  console.log(`Total area wilayah: ${totalArea.toFixed(2)} km²`);
}

// Render all layers
function renderAll(data) {
  // Remove existing layers
  if (geoLayer) geoLayer.remove();
  if (heat) heat.remove();
  if (labelLayer) labelLayer.remove();
  
  // Add choropleth layer
  geoLayer = L.geoJSON(data, {
    style: style,
    onEachFeature: onEachFeature
  }).addTo(map);
  
  // Add heatmap layer
  const densities = data.features.map(f => f.properties.Kepadatan_jiwa_per_km2 || 0);
  const maxD = Math.max(...densities, 1);
  const pts = data.features.map(f => {
    const c = turf.centroid(f).geometry.coordinates;
    const density = f.properties.Kepadatan_jiwa_per_km2 || 0;
    return [c[1], c[0], density / maxD];
  });
  
  heat = L.heatLayer(pts, {
    radius: 30,
    blur: 25,
    maxZoom: 15,
    gradient: {
      0.0: '#FFEDA0',
      0.3: '#FEB24C',
      0.5: '#FC4E2A',
      0.7: '#E31A1C',
      0.9: '#BD0026',
      1.0: '#800026'
    }
  });
  
  if (showHeatmap) {
    heat.addTo(map);
  }
  
  // Add labels
  if (showLabels) {
    addLabels(data);
  }
  
  // Fit bounds
  map.fitBounds(geoLayer.getBounds());
}

// Add labels to map
function addLabels(data) {
  if (labelLayer) labelLayer.remove();
  
  labelLayer = L.layerGroup();
  
  data.features.forEach(f => {
    const centroid = turf.centroid(f);
    const name = f.properties.NAMOBJ || f.properties.nama || f.properties.NAME || 'Unknown';
    const density = f.properties.Kepadatan_jiwa_per_km2 || 0;
    
    const label = L.divIcon({
      className: 'map-label',
      html: `<div style="background: rgba(255,255,255,0.9); padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 11px; color: #333; box-shadow: 0 2px 4px rgba(0,0,0,0.2); white-space: nowrap;">${name}<br/><span style="font-size: 10px; color: #667eea;">${density.toLocaleString('id-ID')} jiwa/km²</span></div>`,
      iconSize: null
    });
    
    L.marker([centroid.geometry.coordinates[1], centroid.geometry.coordinates[0]], {
      icon: label
    }).addTo(labelLayer);
  });
  
  labelLayer.addTo(map);
}

// Event Listeners

// Search functionality
document.getElementById('searchInput').addEventListener('input', function() {
  const query = this.value.toLowerCase();
  const select = document.getElementById('kecSelect');
  
  if (query === '') {
    select.value = 'all';
    renderAll(geojsonData);
    return;
  }
  
  const filtered = {
    type: 'FeatureCollection',
    features: geojsonData.features.filter(f => {
      const name = (f.properties.NAMOBJ || f.properties.nama || '').toLowerCase();
      return name.includes(query);
    })
  };
  
  if (filtered.features.length > 0) {
    renderAll(filtered);
  }
});

// Dropdown filter
document.getElementById('kecSelect').addEventListener('change', function() {
  const v = this.value;
  document.getElementById('searchInput').value = '';
  
  if (v === 'all') {
    renderAll(geojsonData);
    return;
  }
  
  const filtered = {
    type: 'FeatureCollection',
    features: geojsonData.features.filter(f => {
      return (f.properties.NAMOBJ || f.properties.nama || '') === v;
    })
  };
  
  renderAll(filtered);
});

// Choropleth toggle
document.getElementById('btnChoropleth').addEventListener('click', function() {
  this.classList.toggle('active');
  showChoropleth = this.classList.contains('active');
  
  if (geoLayer) {
    geoLayer.setStyle(style);
  }
});

// Heatmap toggle
document.getElementById('btnHeatmap').addEventListener('click', function() {
  this.classList.toggle('active');
  showHeatmap = this.classList.contains('active');
  
  if (showHeatmap && heat) {
    heat.addTo(map);
  } else if (heat) {
    heat.remove();
  }
});

// Labels toggle
document.getElementById('btnLabels').addEventListener('click', function() {
  this.classList.toggle('active');
  showLabels = this.classList.contains('active');
  
  if (showLabels && geojsonData) {
    addLabels(geojsonData);
  } else if (labelLayer) {
    labelLayer.remove();
  }
});

// Borders toggle
document.getElementById('btnBorders').addEventListener('click', function() {
  this.classList.toggle('active');
  showBorders = this.classList.contains('active');
  
  if (geoLayer) {
    geoLayer.setStyle(style);
  }
});

// Reset button
document.getElementById('resetBtn').addEventListener('click', function() {
  document.getElementById('kecSelect').value = 'all';
  document.getElementById('searchInput').value = '';
  document.getElementById('infoPanel').style.display = 'none';
  
  // Reset all toggles to active
  document.getElementById('btnChoropleth').classList.add('active');
  document.getElementById('btnHeatmap').classList.add('active');
  document.getElementById('btnLabels').classList.add('active');
  document.getElementById('btnBorders').classList.add('active');
  
  showChoropleth = true;
  showHeatmap = true;
  showLabels = true;
  showBorders = true;
  
  renderAll(geojsonData);
  map.setView([0.4475, 101.4565], 11);
});

// Statistics button
document.getElementById('statsBtn').addEventListener('click', function() {
  showStatisticsModal();
});

// Show statistics modal
function showStatisticsModal() {
  if (!geojsonData) return;
  
  const features = geojsonData.features;
  const densities = features.map(f => f.properties.Kepadatan_jiwa_per_km2 || 0).sort((a, b) => b - a);
  
  // Top 5 most dense
  const top5 = features
    .map(f => ({
      name: f.properties.NAMOBJ || f.properties.nama || 'Unknown',
      density: f.properties.Kepadatan_jiwa_per_km2 || 0
    }))
    .sort((a, b) => b.density - a.density)
    .slice(0, 5);
  
  // Bottom 5 least dense
  const bottom5 = features
    .map(f => ({
      name: f.properties.NAMOBJ || f.properties.nama || 'Unknown',
      density: f.properties.Kepadatan_jiwa_per_km2 || 0
    }))
    .sort((a, b) => a.density - b.density)
    .slice(0, 5);
  
  let statsHTML = `
    <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; padding: 30px; border-radius: 15px; box-shadow: 0 10px 40px rgba(0,0,0,0.3); z-index: 10001; max-width: 600px; max-height: 80vh; overflow-y: auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 2px solid #667eea; padding-bottom: 15px;">
        <h3 style="margin: 0; color: #667eea;"><i class="fas fa-chart-bar"></i> Statistik Kepadatan Penduduk</h3>
        <button onclick="this.parentElement.parentElement.remove(); document.getElementById('overlay').remove();" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #999; width: auto; padding: 0;">&times;</button>
      </div>
      
      <div style="margin-bottom: 25px;">
        <h4 style="color: #333; margin-bottom: 15px;"><i class="fas fa-arrow-up" style="color: #E31A1C;"></i> Top 5 Kecamatan Terpadat</h4>
        ${top5.map((item, idx) => `
          <div style="display: flex; justify-content: space-between; padding: 10px; background: ${idx % 2 === 0 ? '#f9f9f9' : 'white'}; border-radius: 6px; margin-bottom: 5px;">
            <span style="font-weight: 600;">${idx + 1}. ${item.name}</span>
            <span style="color: #E31A1C; font-weight: bold;">${item.density.toLocaleString('id-ID')} jiwa/km²</span>
          </div>
        `).join('')}
      </div>
      
      <div style="margin-bottom: 25px;">
        <h4 style="color: #333; margin-bottom: 15px;"><i class="fas fa-arrow-down" style="color: #4CAF50;"></i> Top 5 Kecamatan Jarang Penduduk</h4>
        ${bottom5.map((item, idx) => `
          <div style="display: flex; justify-content: space-between; padding: 10px; background: ${idx % 2 === 0 ? '#f9f9f9' : 'white'}; border-radius: 6px; margin-bottom: 5px;">
            <span style="font-weight: 600;">${idx + 1}. ${item.name}</span>
            <span style="color: #4CAF50; font-weight: bold;">${item.density.toLocaleString('id-ID')} jiwa/km²</span>
          </div>
        `).join('')}
      </div>
      
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px;">
        <h4 style="margin: 0 0 15px 0;"><i class="fas fa-info-circle"></i> Ringkasan Statistik</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
          <div>
            <div style="font-size: 12px; opacity: 0.9;">Kepadatan Tertinggi</div>
            <div style="font-size: 20px; font-weight: bold;">${densities[0].toLocaleString('id-ID')}</div>
          </div>
          <div>
            <div style="font-size: 12px; opacity: 0.9;">Kepadatan Terendah</div>
            <div style="font-size: 20px; font-weight: bold;">${densities[densities.length - 1].toLocaleString('id-ID')}</div>
          </div>
          <div>
            <div style="font-size: 12px; opacity: 0.9;">Rata-rata</div>
            <div style="font-size: 20px; font-weight: bold;">${Math.round(densities.reduce((a, b) => a + b, 0) / densities.length).toLocaleString('id-ID')}</div>
          </div>
          <div>
            <div style="font-size: 12px; opacity: 0.9;">Total Kecamatan</div>
            <div style="font-size: 20px; font-weight: bold;">${features.length}</div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Create overlay
  const overlay = document.createElement('div');
  overlay.id = 'overlay';
  overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10000;';
  overlay.onclick = function() {
    this.remove();
    document.querySelector('[style*="z-index: 10001"]').remove();
  };
  
  document.body.insertAdjacentHTML('beforeend', statsHTML);
  document.body.appendChild(overlay);
}

// Add legend
const legend = L.control({position: 'bottomright'});
legend.onAdd = function(map) {
  const div = L.DomUtil.create('div', 'legend');
  const grades = [0, 500, 1000, 2500, 5000, 10000, 20000];
  
  div.innerHTML = '<b><i class="fas fa-layer-group"></i> Kepadatan Penduduk<br/>(jiwa/km²)</b><br/>';
  
  for (let i = 0; i < grades.length; i++) {
    div.innerHTML += `
      <div class="legend-item">
        <span class="legend-color" style="background: ${getColor(grades[i] + 1)}"></span>
        <span>${grades[i].toLocaleString('id-ID')}${grades[i + 1] ? ' – ' + grades[i + 1].toLocaleString('id-ID') : '+'}</span>
      </div>
    `;
  }
  
  return div;
};
legend.addTo(map);

// Add coordinates display
const coordsCtrl = L.control({position: 'bottomleft'});
coordsCtrl.onAdd = function() {
  const d = L.DomUtil.create('div', 'coords');
  d.id = 'coords';
  d.innerHTML = '<i class="fas fa-map-marker-alt"></i> 0.000000, 0.000000';
  return d;
};
coordsCtrl.addTo(map);

map.on('mousemove', function(e) {
  document.getElementById('coords').innerHTML = 
    `<i class="fas fa-map-marker-alt"></i> ${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;
});

// Add scale control
L.control.scale({
  position: 'bottomleft',
  imperial: false,
  metric: true
}).addTo(map);

// Add attribution
L.control.attribution({
  position: 'bottomright',
  prefix: '<a href="https://leafletjs.com">Leaflet</a>'
}).addTo(map);

console.log('WebGIS Pekanbaru Enhanced - Loaded Successfully!');