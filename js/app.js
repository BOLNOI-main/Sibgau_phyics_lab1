(function(app) {
  const toggleK = document.getElementById('toggleK');
  const toggleP2 = document.getElementById('toggleP2');
  const p2Btns = document.querySelectorAll('#p2Btns .p2-pos-btn');
  const potKnob = document.getElementById('potKnob');
  const coilRotSlider = document.getElementById('coilRotSlider');

  function updateStatusLabels() {
    const activeMa = app.getActiveCurrentMa();
    const kEl = document.getElementById('statusK');
    kEl.textContent = app.state.power ? 'ВКЛ' : 'ВЫКЛ';
    kEl.style.color = app.state.power ? '#047857' : '#be123c';

    const p2Text = app.state.polarity === 1 ? 'Вверх (+)' : (app.state.polarity === -1 ? 'Вниз (−)' : '0 (среднее)');
    document.getElementById('statusP2').textContent = p2Text;
    document.getElementById('statusJ').textContent = activeMa + ' мА (' + (activeMa / 1000).toFixed(3) + ' А)';
    document.getElementById('digitalHint').textContent = activeMa + ' мА';

    const canRecordRight = app.state.power && app.state.polarity === 1 && app.state.targetMa > 0;
    const canRecordLeft = app.state.power && app.state.polarity === -1 && app.state.targetMa > 0;
    document.getElementById('btnRecordRight').disabled = !canRecordRight;
    document.getElementById('btnRecordLeft').disabled = !canRecordLeft;
  }

  function setPotentiometerMa(ma) {
    app.state.targetMa = Math.max(0, Math.min(150, Math.round(ma)));
    const angle = -135 + (app.state.targetMa / 150) * 270;
    potKnob.style.transform = 'rotate(' + angle + 'deg)';
    if (app.rollJitter) app.rollJitter();
    updateStatusLabels();
  }

  const p2Cycle = new Array(0, 1, 0, -1);
  let p2CycleIdx = 0;

  function setP2Polarity(pol) {
    app.state.polarity = pol;
    toggleP2.classList.remove('pos-1', 'pos-0', 'pos--1');
    toggleP2.classList.add('pos-' + pol);
    p2Btns.forEach(function(b) {
      b.classList.toggle('active', parseInt(b.dataset.pol, 10) === pol);
    });
    if (app.rollJitter) app.rollJitter();
    updateStatusLabels();
  }

  const chkRandomError = document.getElementById('chkRandomError');
  if (chkRandomError) {
    chkRandomError.addEventListener('change', function(e) {
      app.state.randomError = e.target.checked;
      if (app.rollJitter) app.rollJitter();
    });
  }

  toggleK.addEventListener('click', function() {
    app.state.power = !app.state.power;
    toggleK.classList.toggle('on', app.state.power);
    toggleK.classList.toggle('off', !app.state.power);
    updateStatusLabels();
  });

  toggleP2.addEventListener('click', function() {
    p2CycleIdx = (p2CycleIdx + 1) % p2Cycle.length;
    setP2Polarity(p2Cycle[p2CycleIdx]);
  });

  p2Btns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      const pol = parseInt(btn.dataset.pol, 10);
      p2CycleIdx = pol === 1 ? 1 : (pol === -1 ? 3 : 0);
      setP2Polarity(pol);
    });
  });

  let draggingKnob = false, startY = 0, startMa = 0;
  potKnob.addEventListener('mousedown', function(e) {
    draggingKnob = true;
    startY = e.clientY;
    startMa = app.state.targetMa;
    e.preventDefault();
  });
  window.addEventListener('mousemove', function(e) {
    if (!draggingKnob) return;
    setPotentiometerMa(startMa + (startY - e.clientY) * 0.8);
  });
  window.addEventListener('mouseup', function() { draggingKnob = false; });

  potKnob.addEventListener('touchstart', function(e) {
    draggingKnob = true;
    startY = e.touches[0].clientY;
    startMa = app.state.targetMa;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchmove', function(e) {
    if (!draggingKnob) return;
    setPotentiometerMa(startMa + (startY - e.touches[0].clientY) * 0.8);
  }, { passive: false });
  window.addEventListener('touchend', function() { draggingKnob = false; });

  potKnob.addEventListener('wheel', function(e) {
    e.preventDefault();
    setPotentiometerMa(app.state.targetMa + (e.deltaY < 0 ? 5 : -5));
  });

  document.getElementById('potMinusBtn').addEventListener('click', function() { setPotentiometerMa(app.state.targetMa - 5); });
  document.getElementById('potPlusBtn').addEventListener('click', function() { setPotentiometerMa(app.state.targetMa + 5); });

  coilRotSlider.addEventListener('input', function(e) {
    app.state.coilDeg = parseInt(e.target.value, 10);
    document.getElementById('coilDegLbl').textContent = app.state.coilDeg + '°';
  });
  document.getElementById('zeroCoilBtn').addEventListener('click', function() {
    app.state.coilDeg = 0;
    coilRotSlider.value = 0;
    document.getElementById('coilDegLbl').textContent = '0°';
  });

  function recordMeasurement(side) {
    const ma = app.getActiveCurrentMa();
    if (ma === 0) {
      alert('Сначала включите тумблер K, выберите полярность П₂ и установите ток ручкой П₁!');
      return;
    }
    const rawDeg = Math.abs(app.state.needleDeg - app.state.coilDeg);
    const degRounded = Math.round(rawDeg * 10) / 10;
    const currentA = ma / 1000;

    let row = app.state.rows.find(function(r) { return r.ma === ma; });
    if (!row) {
      row = { ma: ma, currentA: currentA, alphaRight: null, alphaLeft: null };
      app.state.rows.push(row);
      app.state.rows.sort(function(a, b) { return a.ma - b.ma; });
    }
    if (side === 'right') row.alphaRight = degRounded;
    else row.alphaLeft = degRounded;

    app.renderReportTable();
  }

  document.getElementById('btnRecordRight').addEventListener('click', function() { recordMeasurement('right'); });
  document.getElementById('btnRecordLeft').addEventListener('click', function() { recordMeasurement('left'); });

  document.getElementById('btnAutoVariant').addEventListener('click', function() {
    app.state.power = true;
    toggleK.classList.add('on');
    toggleK.classList.remove('off');
    app.state.coilDeg = 0;
    coilRotSlider.value = 0;
    document.getElementById('coilDegLbl').textContent = '0°';

    const curList = app.VARIANTS_DATA[app.state.selectedVariant].filter(function(v) { return v !== null; });
    app.state.rows = new Array();

    curList.forEach(function(ma) {
      const I = ma / 1000;
      const Hk = (I * app.CONST.TURNS_N) / (2 * app.CONST.RADIUS_M);
      const exactDeg = (Math.atan(Hk / app.CONST.TRUE_HG) * 180) / Math.PI;
      const errR = app.getRandomStepError ? app.getRandomStepError() : 0;
      const errL = app.getRandomStepError ? app.getRandomStepError() : 0;
      const aRight = Math.round((exactDeg + errR) * 10) / 10;
      const aLeft = Math.round((exactDeg + errL) * 10) / 10;
      app.state.rows.push({ ma: ma, currentA: I, alphaRight: aRight, alphaLeft: aLeft });
    });

    setPotentiometerMa(curList[curList.length - 1]);
    setP2Polarity(1);
    updateStatusLabels();
    app.renderReportTable();
  });

  document.getElementById('btnClear').addEventListener('click', function() {
    app.state.rows = new Array();
    app.renderReportTable();
  });

  document.getElementById('btnExportCsv').addEventListener('click', function() {
    if (app.state.rows.length === 0) return;

    const calculated = app.state.rows.map(function(r) {
      const aAvg = ((r.alphaRight !== null ? r.alphaRight : (r.alphaLeft || 0)) + (r.alphaLeft !== null ? r.alphaLeft : (r.alphaRight || 0))) / 2;
      const tgA = aAvg > 0 ? Math.tan((aAvg * Math.PI) / 180) : 0;
      const Hg = tgA > 0 ? (r.currentA * app.CONST.TURNS_N) / (2 * app.CONST.RADIUS_M * tgA) : 0;
      return { r: r, aAvg: aAvg, tgA: tgA, Hg: Hg };
    });

    const validHg = calculated.filter(function(item) { return item.Hg > 0; });
    const meanHg = validHg.length > 0
      ? (validHg.reduce(function(sum, item) { return sum + item.Hg; }, 0) / validHg.length).toFixed(2).replace('.', ',')
      : '';

    let csv = "П/п;J, А;α', град;α'', град;α_ср, град;tg α_ср;H_г, А/м;H_г ср, А/м\n";
    calculated.forEach(function(item, i) {
      const r = item.r;
      const meanCol = (i === 0) ? meanHg : '';
      csv += (i + 1) + ';' + r.currentA.toFixed(3).replace('.', ',') + ';' +
             (r.alphaRight !== null ? r.alphaRight.toString().replace('.', ',') : '') + ';' +
             (r.alphaLeft !== null ? r.alphaLeft.toString().replace('.', ',') : '') + ';' +
             item.aAvg.toFixed(2).replace('.', ',') + ';' + item.tgA.toFixed(3).replace('.', ',') + ';' +
             item.Hg.toFixed(2).replace('.', ',') + ';' + meanCol + '\n';
    });

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'LR1_Variant_' + app.state.selectedVariant + '.csv';
    a.click();
  });

  // Модальное окно методички (PDF)
  const pdfModal = document.getElementById('pdfModal');
  const pdfFrame = document.getElementById('pdfFrame');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const pdfTitle = document.getElementById('pdfTitle');
  const btnNewTabPdf = document.getElementById('btnNewTabPdf');
  let currentPdfUrl = null;

  if (window.METODICHKA_PDF) {
    try {
      const base64Part = window.METODICHKA_PDF.split(',')[1];
      const binaryStr = atob(base64Part);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      currentPdfUrl = URL.createObjectURL(blob);
      pdfFrame.src = currentPdfUrl;
      btnNewTabPdf.href = currentPdfUrl;
    } catch (err) {
      pdfFrame.src = window.METODICHKA_PDF;
      btnNewTabPdf.href = window.METODICHKA_PDF;
    }
  }

  btnNewTabPdf.addEventListener('click', function(e) {
    if (currentPdfUrl) {
      e.preventDefault();
      window.open(currentPdfUrl, '_blank');
    }
  });

  document.getElementById('btnOpenPdf').addEventListener('click', function() {
    pdfModal.style.display = 'flex';
  });
  document.getElementById('btnClosePdf').addEventListener('click', function() {
    pdfModal.style.display = 'none';
  });
pdfModal.addEventListener('click', function(e) {
if (e.target === pdfModal) pdfModal.style.display = 'none';
});
document.getElementById('btnPickPdf').addEventListener('click', function() {
pdfFileInput.click();
});
pdfFileInput.addEventListener('change', function(e) {
const file = e.target.files.item(0);
if (!file) return;
if (currentPdfUrl) URL.revokeObjectURL(currentPdfUrl);
currentPdfUrl = URL.createObjectURL(file);
pdfFrame.src = currentPdfUrl;
btnNewTabPdf.href = currentPdfUrl;
pdfTitle.textContent = 'Методичка: ' + file.name;
});
function tick() {
const targetMa = app.getActiveCurrentMa();
app.state.meterNeedleMa += (targetMa - app.state.meterNeedleMa) * 0.2;
const targetDeg = app.getTargetCompassDeg();
const diff = targetDeg - app.state.needleDeg;
app.state.needleVel += diff * 0.14;
app.state.needleVel *= 0.76;
app.state.needleDeg += app.state.needleVel;
const scaleAngle = Math.abs(app.state.needleDeg - app.state.coilDeg);
document.getElementById('statusAlpha').textContent = scaleAngle.toFixed(1) + '°';
app.highlightBradysRow(Math.round(scaleAngle));
app.drawAnalogMeter();
app.drawCoilFront();
app.drawCompassTop();
requestAnimationFrame(tick);
}
// Инициализация приложения
app.buildVariantsTable(setPotentiometerMa);
app.buildBradysTable();
app.renderReportTable();
setPotentiometerMa(0);
updateStatusLabels();
tick();
})(window.LabApp);