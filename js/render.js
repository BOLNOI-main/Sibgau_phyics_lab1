window.LabApp = window.LabApp || {};

(function(app) {
  const bradysRowElements = new Array();
  let lastHighlightedDeg = -1;

  app.buildVariantsTable = function(onSelectMa) {
    const container = document.getElementById('variantsContainer');
    const tbl = document.createElement('table');
    tbl.className = 'var-table';

    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    const th1 = document.createElement('th');
    th1.textContent = 'Вариант';
    const th2 = document.createElement('th');
    th2.colSpan = 10;
    th2.textContent = 'Значения тока J, мА';
    hRow.appendChild(th1);
    hRow.appendChild(th2);
    thead.appendChild(hRow);
    tbl.appendChild(thead);

    const tbody = document.createElement('tbody');
    Object.keys(app.VARIANTS_DATA).forEach(function(vKey) {
      const vNum = parseInt(vKey, 10);
      const vals = app.VARIANTS_DATA[vKey];
      const tr = document.createElement('tr');
      if (vNum === app.state.selectedVariant) tr.classList.add('selected-var');

      const tdVar = document.createElement('td');
      tdVar.style.fontWeight = 'bold';
      tdVar.style.cursor = 'pointer';
      tdVar.textContent = vNum;
      tr.appendChild(tdVar);

      vals.forEach(function(ma) {
        const td = document.createElement('td');
        if (ma !== null) {
          td.className = 'cur-cell';
          td.dataset.ma = ma;
          td.textContent = ma;
        } else {
          td.textContent = '—';
        }
        tr.appendChild(td);
      });

      tr.addEventListener('click', function(e) {
        app.state.selectedVariant = vNum;
        tbody.querySelectorAll('tr').forEach(function(r) { r.classList.remove('selected-var'); });
        tr.classList.add('selected-var');
        if (e.target && e.target.dataset && e.target.dataset.ma) {
          onSelectMa(parseInt(e.target.dataset.ma, 10));
        }
      });

      tbody.appendChild(tr);
    });

    tbl.appendChild(tbody);
    container.appendChild(tbl);
  };

  app.buildBradysTable = function() {
    const container = document.getElementById('bradysContainer');
    const tbl = document.createElement('table');
    tbl.className = 'bradys-table';

    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    const headers = new Array('Град', "0'", "30'", 'Град', "0'", "30'", 'Град', "0'", "30'");
    headers.forEach(function(text) {
      const th = document.createElement('th');
      th.textContent = text;
      hRow.appendChild(th);
    });
    thead.appendChild(hRow);
    tbl.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let i = 0; i < 27; i++) {
      const d1 = 10 + i;
      const d2 = 37 + i;
      const d3 = 64 + i;
      const tr = document.createElement('tr');

      const cells = new Array(
        { text: d1, bold: true }, { text: app.fmtTan(d1, 0) }, { text: app.fmtTan(d1, 30) },
        { text: d2, bold: true }, { text: app.fmtTan(d2, 0) }, { text: app.fmtTan(d2, 30) },
        { text: d3, bold: true }, { text: app.fmtTan(d3, 0) }, { text: d3 === 90 ? '—' : app.fmtTan(d3, 30) }
      );

      cells.forEach(function(c) {
        const td = document.createElement('td');
        if (c.bold) {
          const b = document.createElement('b');
          b.textContent = c.text;
          td.appendChild(b);
        } else {
          td.textContent = c.text;
        }
        tr.appendChild(td);
      });

      tbody.appendChild(tr);
      bradysRowElements.push(tr);
    }

    tbl.appendChild(tbody);
    container.appendChild(tbl);
  };

  app.highlightBradysRow = function(deg) {
    if (deg === lastHighlightedDeg) return;
    lastHighlightedDeg = deg;
    bradysRowElements.forEach(function(tr, idx) {
      const d1 = 10 + idx;
      const d2 = 37 + idx;
      const d3 = 64 + idx;
      tr.classList.toggle('highlight-deg', deg === d1 || deg === d2 || deg === d3);
    });
  };

  app.drawAnalogMeter = function() {
    const canvas = document.getElementById('meterCanvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h + 8;
    const r = 82;

    ctx.clearRect(0, 0, w, h);

    const startA = -Math.PI * 0.78;
    const endA = -Math.PI * 0.22;
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    for (let val = 0; val <= 150; val += 5) {
      const frac = val / 150;
      const a = startA + frac * (endA - startA);
      const isMajor = val % 30 === 0;
      const isMid = val % 15 === 0;
      const tickLen = isMajor ? 10 : (isMid ? 7 : 4);

      ctx.strokeStyle = '#111827';
      ctx.lineWidth = isMajor ? 1.5 : 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - tickLen), cy + Math.sin(a) * (r - tickLen));
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 9px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(val, cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
      }
    }

    ctx.fillStyle = '#374151';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('mA', cx, 64);

    const needleFrac = Math.min(1.05, Math.max(0, app.state.meterNeedleMa / 150));
    const na = startA + needleFrac * (endA - startA);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * (r - 2), cy + Math.sin(na) * (r - 2));
    ctx.stroke();
  };

  app.drawCoilFront = function() {
    const canvas = document.getElementById('coilFrontCanvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const R = 96;

    ctx.clearRect(0, 0, w, h);

    const brassGrad = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
    brassGrad.addColorStop(0, '#5c4928');
    brassGrad.addColorStop(0.5, '#c7a45e');
    brassGrad.addColorStop(1, '#3d2f18');

    ctx.fillStyle = brassGrad;
    ctx.fillRect(cx - 6, 4, 12, 26);
    ctx.fillRect(cx - 6, h - 30, 12, 26);

    ctx.fillStyle = '#292524';
    ctx.fillRect(cx - 11, 22, 22, 14);
    ctx.fillRect(cx - 11, h - 36, 22, 14);

    ctx.strokeStyle = '#181c1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, h - 22);
    ctx.lineTo(cx - 11, h - 22);
    ctx.stroke();

    const scaleX = Math.max(0.25, Math.cos((app.state.coilDeg * Math.PI) / 180));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scaleX, 1);

    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-R + 6, 14, (R - 6) * 2, 7);
    ctx.strokeRect(-R + 6, 14, (R - 6) * 2, 7);
    ctx.restore();

    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx - 26, 2, 52, 12);
    ctx.strokeRect(cx - 26, 2, 52, 12);

    const tipX = Math.sin((app.state.needleDeg * Math.PI) / 180) * 22;
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, 8);
    ctx.lineTo(cx + tipX, 8);
    ctx.stroke();

    ctx.strokeStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cx, 8);
    ctx.lineTo(cx - tipX, 8);
    ctx.stroke();
  };

  app.drawCompassTop = function() {
    const canvas = document.getElementById('compassTopCanvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = 92;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((app.state.coilDeg * Math.PI) / 180);

    ctx.fillStyle = '#fafaf9';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();

    for (let deg = 0; deg < 360; deg++) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isMajor = deg % 10 === 0;
      const isMid = deg % 5 === 0;
      const len = isMajor ? 11 : (isMid ? 7 : 4);

      ctx.strokeStyle = isMajor ? '#0f172a' : '#64748b';
      ctx.lineWidth = isMajor ? 1.3 : 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * (r - len), Math.sin(rad) * (r - len));
      ctx.lineTo(Math.cos(rad) * r, Math.sin(rad) * r);
      ctx.stroke();

      if (isMajor && deg % 20 === 0) {
        let lbl = deg;
        if (deg > 90 && deg <= 180) lbl = 180 - deg;
        else if (deg > 180 && deg <= 270) lbl = deg - 180;
        else if (deg > 270) lbl = 360 - deg;

        ctx.fillStyle = lbl === 0 ? '#dc2626' : '#0f172a';
        ctx.font = lbl === 0 ? 'bold 11px Arial' : '9.5px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, Math.cos(rad) * (r - 20), Math.sin(rad) * (r - 20));
      }
    }
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((app.state.needleDeg * Math.PI) / 180);

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(0, -r + 6);
    ctx.lineTo(5, 0);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, r - 6);
    ctx.lineTo(5, 0);
    ctx.lineTo(-5, 0);
ctx.closePath();
ctx.fill();
ctx.fillStyle = '#e2e8f0';
ctx.beginPath();
ctx.arc(0, 0, 4, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
};
app.renderReportTable = function() {
const container = document.getElementById('reportContainer');
container.innerHTML = '';
const tbl = document.createElement('table');
tbl.className = 'report-table';
const thead = document.createElement('thead');
const hRow = document.createElement('tr');
const cols = new Array('П/п', 'J, А', "α', град", "α'', град", 'α ср, град', 'tg α ср', 'Hг, А/м', 'Hг ср, А/м');
cols.forEach(function(colName) {
const th = document.createElement('th');
th.textContent = colName;
hRow.appendChild(th);
});
thead.appendChild(hRow);
tbl.appendChild(thead);
const tbody = document.createElement('tbody');
if (app.state.rows.length === 0) {
const tr = document.createElement('tr');
const td = document.createElement('td');
td.colSpan = 8;
td.style.color = '#64748b';
td.style.padding = '16px';
td.textContent = "Нет записей. Включите тумблер K, выберите полярность П₂, установите ток ручкой П₁ (или кликните по значению в таблице вариантов) и нажмите «Записать α'» и «Записать α''».";
tr.appendChild(td);
tbody.appendChild(tr);
tbl.appendChild(tbody);
container.appendChild(tbl);
document.getElementById('statusHgMean').textContent = '—';
return;
}
const validHg = new Array();
const computed = app.state.rows.map(function(r, i) {
let aAvg = null;
if (r.alphaRight !== null && r.alphaLeft !== null) aAvg = (r.alphaRight + r.alphaLeft) / 2;
else if (r.alphaRight !== null) aAvg = r.alphaRight;
else if (r.alphaLeft !== null) aAvg = r.alphaLeft;
let tgA = null;
let Hg = null;
if (aAvg !== null && aAvg > 0) {
tgA = Math.tan((aAvg * Math.PI) / 180);
Hg = (r.currentA * app.CONST.TURNS_N) / (2 * app.CONST.RADIUS_M * tgA);
validHg.push(Hg);
}
return {
num: i + 1, currentA: r.currentA,
alphaRight: r.alphaRight, alphaLeft: r.alphaLeft,
aAvg: aAvg, tgA: tgA, Hg: Hg
};
});
const meanHg = validHg.length > 0 ? validHg.reduce(function(s, v) { return s + v; }, 0) / validHg.length : null;
computed.forEach(function(r, idx) {
const tr = document.createElement('tr');
const rowValues = new Array(
r.num, r.currentA.toFixed(3),
r.alphaRight !== null ? r.alphaRight.toFixed(1) : '—',
r.alphaLeft !== null ? r.alphaLeft.toFixed(1) : '—',
r.aAvg !== null ? r.aAvg.toFixed(2) : '—',
r.tgA !== null ? r.tgA.toFixed(3) : '—',
r.Hg !== null ? r.Hg.toFixed(2) : '—'
);
rowValues.forEach(function(val, cIdx) {
const td = document.createElement('td');
if (cIdx === 6) {
const b = document.createElement('b');
b.textContent = val;
td.appendChild(b);
} else {
td.textContent = val;
}
tr.appendChild(td);
});
if (idx === 0) {
const tdMean = document.createElement('td');
tdMean.rowSpan = computed.length;
tdMean.style.background = '#f0fdf4';
tdMean.style.fontSize = '15px';
const bMean = document.createElement('b');
bMean.textContent = meanHg !== null ? meanHg.toFixed(2) : '—';
tdMean.appendChild(bMean);
tr.appendChild(tdMean);
}
tbody.appendChild(tr);
});
tbl.appendChild(tbody);
container.appendChild(tbl);
document.getElementById('statusHgMean').textContent = meanHg !== null ? meanHg.toFixed(2) + ' А/м' : '—';
};
})(window.LabApp);