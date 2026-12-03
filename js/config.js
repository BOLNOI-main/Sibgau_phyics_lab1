window.LabApp = window.LabApp || {};

(function(app) {
  const DIAMETER_CM = 15.0;

  app.CONST = {
    RADIUS_M: (DIAMETER_CM / 2) / 100,
    TURNS_N: 65,
    TRUE_HG: 15.2
  };

  app.VARIANTS_DATA = {
    1: new Array(15, 30, 45, 60, 75, 90, 105, 120, 135, 150),
    2: new Array(20, 30, 40, 50, 60, 70, 80, 90, 100, 110),
    3: new Array(25, 35, 45, 55, 65, 75, 85, 95, 105, 115),
    4: new Array(30, 35, 40, 45, 50, 55, 60, 65, 70, 75),
    5: new Array(25, 40, 55, 70, 85, 100, 115, 130, 145, null),
    6: new Array(20, 35, 50, 65, 80, 95, 110, 125, 140, null),
    7: new Array(20, 40, 60, 80, 90, 100, 110, 120, 130, 140)
  };

    const ERROR_STEPS = new Array(0.1, 0.2, 0.3, 0.4, 0.5);

  app.getRandomStepError = function() {
    if (!app.state.randomError) return 0;
    const mag = ERROR_STEPS[Math.floor(Math.random() * ERROR_STEPS.length)];
    const sign = Math.random() < 0.5 ? -1 : 1;
    return mag * sign;
  };

  app.state = {
    power: false,
    polarity: 0,
    targetMa: 0,
    meterNeedleMa: 0,
    needleDeg: 0,
    needleVel: 0,
    coilDeg: 0,
    selectedVariant: 1,
    randomError: false,
    jitterDeg: 0,
    rows: new Array()
  };

  app.rollJitter = function() {
    app.state.jitterDeg = app.getRandomStepError();
  };

  app.getActiveCurrentMa = function() {
    if (!app.state.power || app.state.polarity === 0) return 0;
    return app.state.targetMa;
  };

  app.getTargetCompassDeg = function() {
    const ma = app.getActiveCurrentMa();
    if (ma === 0) return 0;
    const I = (ma / 1000) * app.state.polarity;
    const Hk = (I * app.CONST.TURNS_N) / (2 * app.CONST.RADIUS_M);
    const phiRad = (app.state.coilDeg * Math.PI) / 180;
    const Hx = Hk * Math.cos(phiRad);
    const Hy = app.CONST.TRUE_HG - Hk * Math.sin(phiRad);
    const baseDeg = (Math.atan2(Hx, Hy) * 180) / Math.PI;
    return baseDeg + (app.state.jitterDeg * app.state.polarity);
  };


  app.fmtTan = function(deg, min) {
    if (deg === 90) return '∞';
    const rad = ((deg + min / 60) * Math.PI) / 180;
    return Math.tan(rad).toFixed(3).replace('.', ',');
  };
})(window.LabApp);
