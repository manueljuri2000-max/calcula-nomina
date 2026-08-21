/* ===========================================================
   LÓGICA DE CÁLCULO — Nómina neta España 2026
   =========================================================== */

const state = {
  mode: 'bruto',
  step: 1,
  salario: 0,
  contrato: 'indefinido',
  jornada: 100,
  ccaa: 'madrid',
  sector: 'general',
  civil: 'soltero',
  hijos: 0,
  hijosmenores3: 0,
  hijosdisc: 'no',
  edad: '35-65',
  discapacidad: 'no',
  pensionista: 'no',
  ascendientes: 0,
  especie: 'no',
  esp: { medico:0, rest:0, trans:0, guard:0, coche:0 },
  pp_empresa: 0,
  pp_propia: 0,
  hipoteca: 'no',
  pensionComp: 0,
  deducauto: [],
  regimen: 'general',
  reduchijos: 'no',
  erte: 'no',
  pagas: 12
};

// ---------- CONSTANTES FISCALES 2026 ----------
// SMI 2026 proyectado (estimación: ~1.184 €/mes × 14 pagas)
const SMI_ANUAL_14 = 16576;
// Tope máximo de cotización 2026 (estimación según actualizaciones del MEI)
const TOPE_SS_MES = 5020.00;
// MEI 2026: 0,80% total (0,67% empresa + 0,13% trabajador), subida progresiva hacia 2029
const TIPO_MEI_TRABAJADOR = 0.0013;
// Cuota de solidaridad 2026 (ingresos por encima del tope): 0,92% trabajador para el primer tramo
// (no aplica al cálculo normal a menos que supere el tope — lo aproximamos)

// Tramos estatales IRPF 2026
const TRAMOS_ESTATAL = [
  [12450, 0.095],
  [20200, 0.12],
  [35200, 0.15],
  [60000, 0.185],
  [300000, 0.225],
  [Infinity, 0.245],
];

// Escalas autonómicas 2026 (orientativas, según leyes de cada CCAA actualizadas)
const TRAMOS_CCAA = {
  madrid:        [[13362.22,0.085],[18004.63,0.107],[35425.68,0.128],[57320.40,0.174],[Infinity,0.205]],
  cataluna:      [[12450,0.105],[17707.20,0.12],[21000,0.14],[33007.20,0.185],[53407.20,0.215],[90000,0.235],[120000,0.245],[175000,0.255],[Infinity,0.255]],
  valencia:      [[12000,0.09],[22000,0.12],[32000,0.15],[42000,0.175],[52000,0.195],[65000,0.2375],[80000,0.27],[120000,0.284],[175000,0.294],[Infinity,0.295]],
  andalucia:     [[13000,0.09],[21000,0.12],[35200,0.15],[50000,0.185],[60000,0.225],[120000,0.235],[Infinity,0.2368]],
  aragon:        [[12450,0.095],[20200,0.12],[35200,0.15],[50000,0.185],[60000,0.225],[80000,0.225],[90000,0.235],[130000,0.245],[Infinity,0.25]],
  asturias:      [[12450,0.1],[17707.20,0.12],[33007.20,0.14],[53407.20,0.185],[70000,0.215],[90000,0.225],[175000,0.25],[Infinity,0.255]],
  baleares:      [[10000,0.09],[18000,0.1125],[30000,0.1425],[48000,0.175],[70000,0.1925],[90000,0.2275],[120000,0.235],[175000,0.2475],[Infinity,0.255]],
  canarias:      [[12450,0.09],[17707.20,0.12],[33007.20,0.14],[53407.20,0.185],[90000,0.235],[120000,0.245],[Infinity,0.26]],
  cantabria:     [[13000,0.085],[21000,0.11],[35200,0.145],[60000,0.18],[90000,0.225],[Infinity,0.2475]],
  castillalamancha:[[12450,0.095],[20200,0.12],[35200,0.15],[60000,0.185],[Infinity,0.225]],
  castillayleon: [[12450,0.09],[20200,0.12],[35200,0.14],[53407.20,0.185],[Infinity,0.215]],
  extremadura:   [[12450,0.08],[20200,0.10],[24200,0.16],[35200,0.175],[60000,0.21],[80200,0.235],[99200,0.24],[120200,0.245],[Infinity,0.25]],
  galicia:       [[12985.45,0.09],[21068.10,0.1165],[35200,0.1485],[47600,0.185],[60000,0.2155],[Infinity,0.225]],
  larioja:       [[12450,0.08],[20200,0.106],[35200,0.136],[40000,0.175],[50000,0.185],[60000,0.19],[120000,0.245],[Infinity,0.27]],
  murcia:        [[12450,0.095],[20200,0.112],[34000,0.134],[60000,0.172],[Infinity,0.225]],
  navarra:       [[4458,0.13],[10080,0.22],[23020,0.32],[40030,0.36],[57220,0.4],[73200,0.44],[97200,0.47],[136600,0.49],[191240,0.5],[Infinity,0.52]],
  paisvasco:     [[17510,0.23],[34900,0.28],[52240,0.35],[73310,0.4],[104790,0.45],[153310,0.46],[191650,0.47],[Infinity,0.49]],
  ceuta:         [[12450,0.095],[20200,0.12],[35200,0.15],[60000,0.185],[300000,0.225],[Infinity,0.245]],
  melilla:       [[12450,0.095],[20200,0.12],[35200,0.15],[60000,0.185],[300000,0.225],[Infinity,0.245]],
};
const CEUTA_MELILLA_BONIF = 0.60;

const CCAA_NAMES = {
  madrid:"Madrid", cataluna:"Cataluña", valencia:"C. Valenciana", andalucia:"Andalucía",
  aragon:"Aragón", asturias:"Asturias", baleares:"Baleares", canarias:"Canarias",
  cantabria:"Cantabria", castillalamancha:"C-La Mancha", castillayleon:"Castilla y León",
  extremadura:"Extremadura", galicia:"Galicia", larioja:"La Rioja", murcia:"Murcia",
  navarra:"Navarra", paisvasco:"País Vasco", ceuta:"Ceuta", melilla:"Melilla"
};

// ---------- HELPERS ----------
const euros = (n) => new Intl.NumberFormat('es-ES',{minimumFractionDigits:2, maximumFractionDigits:2}).format(n) + ' €';
const pct   = (n) => new Intl.NumberFormat('es-ES',{minimumFractionDigits:2, maximumFractionDigits:2}).format(n) + ' %';
const parseMoney = (v) => {
  if (!v) return 0;
  const s = String(v).replace(/\./g,'').replace(/,/g,'.').replace(/[^\d.-]/g,'');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

function applyProgressive(base, tramos) {
  let cuota = 0, prev = 0;
  for (const [hasta, tipo] of tramos) {
    if (base <= hasta) { cuota += (base - prev) * tipo; return cuota; }
    cuota += (hasta - prev) * tipo;
    prev = hasta;
  }
  return cuota;
}

// Reducción por rendimientos del trabajo 2026 (actualizada)
function reduccionRT(bruto) {
  // Umbrales actualizados 2026 (proyección con IPC)
  if (bruto <= 15876) return 7302;
  if (bruto <= 19747.50) return 7302 - 1.886 * (bruto - 15876);
  return 2000;
}

function minimoDescendientes(nHijos, menores3) {
  const tabla = [0, 2400, 2400+2700, 2400+2700+4000, 2400+2700+4000+4500];
  let min;
  if (nHijos <= 4) min = tabla[nHijos];
  else min = tabla[4] + (nHijos - 4) * 4500;
  min += menores3 * 2800;
  return min;
}

function minimoDiscapacidad(disc) {
  switch(disc){
    case '33': return 3000;
    case '65': return 9000;
    case '65mov': return 12000;
    default: return 0;
  }
}

function calcular(s = state) {
  const jornadaMult = s.jornada / 100;
  const bruto = s.salario * jornadaMult;

  // Seguridad Social trabajador (tipos 2026)
  const desempleoTipo = (s.contrato === 'indefinido' || s.contrato === 'practicas') ? 0.0155 : 0.0160;
  const tipoSSTotal = 0.0470 + desempleoTipo + 0.0010 + TIPO_MEI_TRABAJADOR;
  let baseMesSS = Math.min(bruto / 12, TOPE_SS_MES);
  let ssAnual = baseMesSS * 12 * tipoSSTotal;
  if (s.sector === 'hogar') ssAnual *= 0.9;

  const especie = s.especie === 'si' ?
    (s.esp.medico + s.esp.rest + s.esp.trans + s.esp.guard + s.esp.coche) : 0;

  const topePP = s.pp_empresa > 0 ? 8500 : 1500;
  const aportPP = Math.min(s.pp_propia, topePP) + s.pp_empresa;

  const integro = bruto + especie;
  const redRT = reduccionRT(integro);
  const rendNeto = Math.max(0, integro - ssAnual - redRT);

  let baseImp = rendNeto - s.pensionComp;
  const topePP30 = rendNeto * 0.30;
  const ppAplic = Math.min(aportPP, topePP30);
  baseImp -= ppAplic;
  baseImp = Math.max(0, baseImp);

  let minPersonal = 5550;
  if (s.edad === 'mayor65') minPersonal += 1150;
  if (s.civil === 'conjunta') minPersonal += 3400;
  if (s.civil === 'viudo') minPersonal += 2150;

  const minDesc = minimoDescendientes(s.hijos, s.hijosmenores3);
  let minHijoDisc = 0;
  if (s.hijos > 0 && s.hijosdisc !== 'no') {
    minHijoDisc = (s.hijosdisc === '33') ? 3000 : 9000;
  }
  const minAsc = s.ascendientes * 1150;
  const minDisc = minimoDiscapacidad(s.discapacidad);
  const minimoTotal = minPersonal + minDesc + minHijoDisc + minAsc + minDisc;

  const tramosAut = TRAMOS_CCAA[s.ccaa] || TRAMOS_CCAA.madrid;
  const baseLiq = baseImp;
  const cuotaEstatalBase = applyProgressive(baseLiq, TRAMOS_ESTATAL);
  const cuotaAutBase     = applyProgressive(baseLiq, tramosAut);
  const cuotaEstatalMin  = applyProgressive(Math.min(minimoTotal, baseLiq), TRAMOS_ESTATAL);
  const cuotaAutMin      = applyProgressive(Math.min(minimoTotal, baseLiq), tramosAut);

  let cuotaEstatal = Math.max(0, cuotaEstatalBase - cuotaEstatalMin);
  let cuotaAut     = Math.max(0, cuotaAutBase - cuotaAutMin);

  if (s.ccaa === 'ceuta' || s.ccaa === 'melilla') {
    cuotaEstatal *= (1 - CEUTA_MELILLA_BONIF);
    cuotaAut     *= (1 - CEUTA_MELILLA_BONIF);
  }

  let cuotaIntegra = cuotaEstatal + cuotaAut;

  let deduc = 0;
  if (s.hipoteca === 'si') deduc += 1356;
  if (s.deducauto.includes('alquiler')) deduc += 600;
  if (s.deducauto.includes('nacimiento')) deduc += 300;
  if (s.deducauto.includes('numerosa')) deduc += 600;
  if (s.deducauto.includes('empresanueva')) deduc += 500;

  let cuotaLiquida = Math.max(0, cuotaIntegra - deduc);
  const irpfAnual = cuotaLiquida;
  const netoMonetario = bruto - ssAnual - irpfAnual;
  const tipoIRPF = bruto > 0 ? (irpfAnual / (bruto + especie)) * 100 : 0;

  const divisor = s.pagas;
  const mesNormal = netoMonetario / divisor;
  const mesExtra  = divisor === 14 ? mesNormal * 2 : mesNormal;

  return {
    bruto, especie, ssAnual, baseImp, minimoTotal, baseLiq,
    cuotaEstatal, cuotaAut, cuotaIntegra, deduc, cuotaLiquida,
    irpfAnual, netoAnual: netoMonetario, tipoIRPF,
    mesNormal, mesExtra, divisor
  };
}

/* ========= UI ========= */

document.querySelectorAll('[data-group]').forEach(group => {
  const name = group.dataset.group;
  const multi = group.dataset.multi === "1";
  group.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const val = chip.dataset.v;
    if (multi) {
      chip.classList.toggle('on');
      state[name] = [...group.querySelectorAll('.chip.on')].map(c => c.dataset.v);
    } else {
      group.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
      chip.classList.add('on');
      if (name === 'jornada' || name === 'pagas' || name === 'ascendientes' || name === 'hijosmenores3') {
        state[name] = parseInt(val, 10);
      } else if (name === 'hijos') {
        state[name] = parseInt(val, 10);
        document.getElementById('hijos-extra').classList.toggle('show', state.hijos > 0);
      } else {
        state[name] = val;
      }
    }
    onChange();
  });
});

document.querySelectorAll('.mode-switch button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-switch button').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    state.mode = btn.dataset.mode;
    const salInput = document.getElementById('salario');
    const label = document.getElementById('salary-label');
    if (state.mode === 'neto') {
      label.innerHTML = 'Neto deseado mensual <span class="tip" data-tip="Te calculamos el bruto anual necesario.">i</span>';
      salInput.placeholder = 'Ej: 2.000';
      document.getElementById('step1-title').innerHTML = '¿Cuánto quieres <em>cobrar al mes</em> limpio?';
    } else {
      label.innerHTML = 'Salario bruto anual <span class="tip" data-tip="Lo que pone en tu contrato antes de descuentos.">i</span>';
      salInput.placeholder = 'Ej: 28.000';
      document.getElementById('step1-title').innerHTML = 'Cuéntanos qué pone en tu <em>contrato</em> 👋';
    }
  });
});

function formatThousands(n){
  if (!n && n!==0) return '';
  return new Intl.NumberFormat('es-ES').format(n);
}
function bindMoneyInput(el, cb){
  el.addEventListener('input', () => {
    const raw = parseMoney(el.value);
    el.value = raw ? formatThousands(raw) : el.value;
    cb && cb(raw);
  });
}
bindMoneyInput(document.getElementById('salario'), (n) => {
  state.salario = state.mode === 'neto' ? estimarBrutoDesdeNeto(n * 12) : n;
  document.getElementById('smi-warn').classList.toggle('show', state.mode==='bruto' && n > 0 && n < SMI_ANUAL_14);
  onChange();
});
['esp-medico','esp-rest','esp-trans','esp-guard','esp-coche','pp-empresa','pp-propia','pension-comp'].forEach(id=>{
  const el = document.getElementById(id);
  bindMoneyInput(el, () => {
    const v = parseMoney(el.value);
    if (id.startsWith('esp-')) state.esp[id.replace('esp-','')] = v;
    else if (id === 'pp-empresa') state.pp_empresa = v;
    else if (id === 'pp-propia') state.pp_propia = v;
    else if (id === 'pension-comp') state.pensionComp = v;
    onChange();
  });
});

document.getElementById('ccaa').addEventListener('change', e => { state.ccaa = e.target.value; onChange(); });
document.getElementById('sector').addEventListener('change', e => {
  state.sector = e.target.value;
  document.getElementById('autonomo-note').style.display = (e.target.value === 'autonomo') ? 'block' : 'none';
  onChange();
});

document.querySelector('[data-group="especie"]').addEventListener('click', () => {
  setTimeout(() => document.getElementById('especie-group').classList.toggle('show', state.especie === 'si'), 0);
});

const bar = document.getElementById('bar-fill');
const nodes = document.querySelectorAll('#nodes .node');
const btnNext = document.getElementById('btn-next');
const btnPrev = document.getElementById('btn-prev');

function goToStep(n) {
  state.step = n;
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
  document.querySelector(`.step[data-step="${n}"]`).classList.add('active');
  bar.style.width = (n * 25) + '%';
  document.getElementById('cur-step').textContent = n;
  nodes.forEach((node, i) => {
    node.classList.remove('active','done');
    if (i < n-1) node.classList.add('done');
    else if (i === n-1) node.classList.add('active');
  });
  btnPrev.style.visibility = n === 1 ? 'hidden' : 'visible';
  btnNext.textContent = n === 4 ? 'CALCULAR MI NÓMINA →' : 'Siguiente →';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

btnNext.addEventListener('click', () => {
  if (state.step < 4) goToStep(state.step + 1);
  else showResults();
});
btnPrev.addEventListener('click', () => { if (state.step > 1) goToStep(state.step - 1); });
document.getElementById('btn-reset').addEventListener('click', () => {
  if (confirm('¿Empezar de cero?')) { localStorage.removeItem('calcnom'); location.reload(); }
});

function onChange() {
  saveState();
  if (state.salario <= 0) {
    document.getElementById('mini-bruto').textContent = '— €';
    document.getElementById('mini-ss').textContent = '— €';
    document.getElementById('mini-irpf').textContent = '— %';
    document.getElementById('mini-neto').textContent = '— €';
  } else {
    const r = calcular();
    document.getElementById('mini-bruto').textContent = euros(r.bruto);
    document.getElementById('mini-ss').textContent = euros(r.ssAnual);
    document.getElementById('mini-irpf').textContent = pct(r.tipoIRPF);
    document.getElementById('mini-neto').textContent = euros(r.mesNormal);
  }
  document.getElementById('mini-ccaa').textContent = CCAA_NAMES[state.ccaa] || '—';
}

function estimarBrutoDesdeNeto(netoAnualDeseado) {
  let low = netoAnualDeseado, high = netoAnualDeseado * 2.2;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    const r = calcular({ ...state, salario: mid });
    if (r.netoAnual < netoAnualDeseado) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function animateNumber(el, from, to, dur=1100, decimals=0) {
  const start = performance.now();
  const diff = to - from;
  function tick(now){
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = from + diff * eased;
    el.textContent = new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: decimals, maximumFractionDigits: decimals
    }).format(val);
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function showResults() {
  if (state.salario <= 0) {
    alert('Introduce un salario para continuar.');
    goToStep(1);
    return;
  }
  const r = calcular();
  document.getElementById('wizard').style.display = 'none';
  document.getElementById('results').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const mesEntero = Math.floor(r.mesNormal);
  const mesDec = Math.round((r.mesNormal - mesEntero) * 100);
  animateNumber(document.getElementById('neto-mes-int'), 0, mesEntero, 1300, 0);
  setTimeout(() => {
    document.getElementById('neto-mes-dec').textContent = ',' + String(mesDec).padStart(2,'0');
  }, 1300);

  document.getElementById('neto-anual').textContent = euros(r.netoAnual);
  document.getElementById('tipo-irpf').textContent = pct(r.tipoIRPF);
  document.getElementById('mes-normal').textContent = euros(r.mesNormal);
  document.getElementById('mes-extra').textContent = r.divisor === 14 ? euros(r.mesExtra) : 'Prorrateado';

  const total = r.bruto || 1;
  const pN = (r.netoAnual/total)*100;
  const pI = (r.irpfAnual/total)*100;
  const pS = (r.ssAnual/total)*100;
  setTimeout(() => {
    document.getElementById('seg-neto').style.width = pN + '%';
    document.getElementById('seg-irpf').style.width = pI + '%';
    document.getElementById('seg-ss').style.width = pS + '%';
  }, 100);
  document.getElementById('pct-neto').textContent = pN.toFixed(1)+'%';
  document.getElementById('pct-irpf').textContent = pI.toFixed(1)+'%';
  document.getElementById('pct-ss').textContent = pS.toFixed(1)+'%';
  document.getElementById('amt-neto').textContent = euros(r.netoAnual);
  document.getElementById('amt-irpf').textContent = euros(r.irpfAnual);
  document.getElementById('amt-ss').textContent = euros(r.ssAnual);

  const divisor = r.divisor;
  const body = document.getElementById('receipt-body');
  const rows = [
    ['Salario bruto', r.bruto/divisor, r.bruto, ''],
    ['(-) Cotización SS trabajador', -r.ssAnual/divisor, -r.ssAnual, 'neg'],
    ['(-) Retención IRPF', -r.irpfAnual/divisor, -r.irpfAnual, 'neg'],
  ];
  if (r.especie > 0) rows.splice(1,0,['(+) Retribución en especie', r.especie/divisor, r.especie, '']);
  body.innerHTML = rows.map(([k,m,a,cls])=>`
    <tr><td>${k}</td><td class="${cls}">${euros(m)}</td><td class="${cls}">${euros(a)}</td></tr>
  `).join('') + `
    <tr class="subtotal"><td>Base imponible IRPF</td><td>—</td><td>${euros(r.baseImp)}</td></tr>
    <tr class="subtotal"><td>Cuota íntegra (estatal + autonómica)</td><td>—</td><td>${euros(r.cuotaIntegra)}</td></tr>
    <tr class="subtotal"><td>Deducciones aplicadas</td><td>—</td><td>${euros(r.deduc)}</td></tr>
    <tr class="total"><td>= NETO</td><td>${euros(r.mesNormal)}</td><td>${euros(r.netoAnual)}</td></tr>
  `;

  const comparables = ['madrid','paisvasco','cataluna','valencia','andalucia','navarra','galicia','baleares'];
  const results = comparables.map(c => ({ c, ...calcular({ ...state, ccaa: c }) }))
                            .sort((a,b) => b.mesNormal - a.mesNormal);
  const max = results[0].mesNormal;
  document.getElementById('ccaa-rows').innerHTML = results.map(x => `
    <div class="ccaa-row ${x.c === state.ccaa ? 'current' : ''}">
      <div class="name">${CCAA_NAMES[x.c]}${x.c===state.ccaa?' <span class="tag">Tu CCAA</span>':''}</div>
      <div class="vbar"><div class="fl" style="width:${(x.mesNormal/max*100).toFixed(1)}%"></div></div>
      <div class="amt">${euros(x.mesNormal)}</div>
    </div>
  `).join('');
}

document.getElementById('btn-recalc').addEventListener('click', () => {
  document.getElementById('results').style.display = 'none';
  document.getElementById('wizard').style.display = 'block';
  goToStep(1);
});
document.getElementById('btn-print').addEventListener('click', () => window.print());
document.getElementById('btn-copy').addEventListener('click', async () => {
  const r = calcular();
  const txt = `Mi nómina 2026 (CalculaNómina.es):
Bruto anual: ${euros(r.bruto)}
Cotización SS: ${euros(r.ssAnual)}
IRPF: ${euros(r.irpfAnual)} (${pct(r.tipoIRPF)})
Neto anual: ${euros(r.netoAnual)}
Neto mensual: ${euros(r.mesNormal)}`;
  try { await navigator.clipboard.writeText(txt); } catch(e){}
  const b = document.getElementById('btn-copy');
  const old = b.textContent;
  b.textContent = '✓ Copiado'; setTimeout(()=>b.textContent=old, 1500);
});
document.getElementById('btn-whatsapp').addEventListener('click', () => {
  const r = calcular();
  const txt = encodeURIComponent(`🧮 Mi nómina 2026 según CalculaNómina.es:\n💶 Neto mensual: ${euros(r.mesNormal)}\n📅 Neto anual: ${euros(r.netoAnual)}\nCalcula la tuya: https://calculanomina.es`);
  window.open('https://wa.me/?text=' + txt);
});

document.getElementById('locate-me')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (!navigator.geolocation) return alert('Geolocalización no disponible.');
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude: lat, longitude: lng } = pos.coords;
    const guess = guessCCAAByCoords(lat, lng);
    if (guess) {
      state.ccaa = guess;
      document.getElementById('ccaa').value = guess;
      onChange();
      alert('Hemos detectado: ' + CCAA_NAMES[guess]);
    } else alert('No hemos podido detectar tu CCAA.');
  }, ()=>alert('Permiso denegado.'));
});
function guessCCAAByCoords(lat, lng) {
  if (lat < 36.2 && lng > -6 && lng < -1) return 'andalucia';
  if (lat > 42.5 && lng < -6.5) return 'galicia';
  if (lat > 43 && lng > -3.5 && lng < -1.5) return 'paisvasco';
  if (lat > 42 && lng > -2 && lng < 0) return 'navarra';
  if (lat > 40 && lat < 41.5 && lng > -4.5 && lng < -3) return 'madrid';
  if (lng > 0 && lat > 40 && lat < 43) return 'cataluna';
  if (lat < 40 && lng > -1 && lng < 0.5) return 'valencia';
  if (lat < 35.3 && lng < -14) return 'canarias';
  return null;
}

function saveState(){
  try { localStorage.setItem('calcnom', JSON.stringify(state)); } catch(e){}
}
function loadState(){
  try {
    const s = JSON.parse(localStorage.getItem('calcnom'));
    if (!s) return;
    Object.assign(state, s);
    if (state.salario > 0) document.getElementById('salario').value = formatThousands(state.salario);
    document.getElementById('ccaa').value = state.ccaa;
    document.getElementById('sector').value = state.sector;
    document.querySelectorAll('[data-group]').forEach(g => {
      const name = g.dataset.group;
      const v = state[name];
      if (Array.isArray(v)) {
        g.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', v.includes(c.dataset.v)));
      } else {
        g.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.v == String(v)));
      }
    });
    ['medico','rest','trans','guard','coche'].forEach(k => {
      if (state.esp[k]) document.getElementById('esp-'+k).value = formatThousands(state.esp[k]);
    });
    if (state.pp_empresa) document.getElementById('pp-empresa').value = formatThousands(state.pp_empresa);
    if (state.pp_propia) document.getElementById('pp-propia').value = formatThousands(state.pp_propia);
    if (state.pensionComp) document.getElementById('pension-comp').value = formatThousands(state.pensionComp);
    if (state.hijos > 0) document.getElementById('hijos-extra').classList.add('show');
    if (state.especie === 'si') document.getElementById('especie-group').classList.add('show');
    onChange();
  } catch(e){}
}
loadState();
onChange();
