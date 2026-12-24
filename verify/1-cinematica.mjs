import { AUTO } from '../js/dati.js'; import { Angolo, tabella, cremagliera } from '../js/fisica/cinematica.js'; import { dist, sub, len, D } from '../js/fisica/vettori.js';
import { ok, sez, fine } from './base.mjs';
const N = AUTO.nominali, mk = (as, s) => new Angolo(AUTO[as], s, N[as], AUTO.raggio).regola({});
const A = { AS: mk('ant', 1), AD: mk('ant', -1), PS: mk('post', 1), PD: mk('post', -1) }, f = (x, n = 2) => x.toFixed(n);
sez('Angoli a riposo e simmetria');
for (const k of ['AS', 'PS']) { const m = A[k].risolvi(0), q = A[k === 'AS' ? 'AD' : 'PD'].risolvi(0), n = k === 'AS' ? N.ant : N.post;
  ok(k + ' campanatura e convergenza nominali', Math.abs(m.campanatura - n.campanatura) < .001 && Math.abs(m.convergenza - n.convergenza) < .001, `${f(m.campanatura)}° ${f(m.convergenza)}°`);
  ok(k + ' speculare a destra', Math.abs(m.campanatura - q.campanatura) < 1e-6 && Math.abs(m.W[0] + q.W[0]) < 1e-9);
  ok(k + ' ruota appoggiata a terra', Math.abs(m.impronta[1]) < .001, f(m.impronta[1] * 1000) + ' mm');
  console.log(`     KPI ${f(m.kpi)}°  incidenza ${f(m.incidenza)}°  braccio a terra ${f(m.braccioTerra * 1000, 1)} mm  avancorsa ${f(m.avancorsa * 1000, 1)} mm`); }
{ const m = A.AS.risolvi(0); ok('parte alta della ruota sinistra verso l\'interno con campanatura negativa', m.n[1] > 0); ok('asse di sterzo: parte alta indietro con incidenza positiva', m.T[2] < m.C[2]); }
sez('Vincoli rigidi per tutta l\'escursione (±75 mm) e tutto lo sterzo');
let err = 0; for (const [k, a] of Object.entries(A)) for (let e = -.075; e <= .0751; e += .015) for (const c of k[0] === 'A' ? [-.06, 0, .06] : [0]) { const p = a.risolvi(e, c), z = a.risolvi(0);
  const L = [[dist(p.P, p.Q), a.L0 + a.reg.l], [dist(p.C, a.A[0]), dist(a.C0, a.A[0])], [dist(p.W, p.C), dist(a.W0, a.C0)], [dist(p.P, p.C), dist(a.P0, a.C0)], [dist(p.P, p.W), dist(a.P0, a.W0)]]; if (!a.mc) L.push([dist(p.T, p.C), a.LU], [dist(p.T, p.B[0]), dist(a.alto0, a.B0[0])]);
  for (const [x, y] of L) err = Math.max(err, Math.abs(x - y)); err = Math.max(err, Math.abs(p.W[1] - a.W0[1] - e)); }
ok('nessuno snodo si stacca', err < 1e-6, `errore massimo ${(err * 1000).toExponential(1)} mm`);
sez('Variazione con l\'escursione');
for (const k of ['AS', 'PS']) { console.log('  ' + k + '  mm  camber  toe  carregg.'); for (const e of [-.06, -.03, 0, .03, .06]) { const m = A[k].risolvi(e); console.log(`     ${f(e * 1000, 0).padStart(4)}  ${f(m.campanatura)}  ${f(m.convergenza)}  ${f((m.impronta[0] - A[k].risolvi(0).impronta[0]) * 1000, 1)}`); } }
ok('quadrilateri: in compressione la campanatura diventa più negativa', A.PS.risolvi(.05).campanatura < A.PS.risolvi(0).campanatura - .5);
ok('bump steer contenuto (< 0,25° a ±50 mm)', ['AS', 'PS'].every(k => [-.05, .05].every(e => Math.abs(A[k].risolvi(e).convergenza - A[k].risolvi(0).convergenza) < .25)));
for (const [k, n] of [['AS', 'anteriore'], ['PS', 'posteriore']]) { const t = tabella(A[k], k === 'AS')(0), rc = AUTO.carreggiata / 2 * t[4]; ok('centro di rollio ' + n + ' tra 0 e 150 mm', rc > 0 && rc < .15, f(rc * 1000, 0) + ' mm; rapporto molla/ruota ' + f(t[3])); }
sez('Sterzo');
const c = cremagliera(A.AS, A.AD, 20 * D), l = -A.AS.risolvi(0, c).convergenza, r = A.AD.risolvi(0, c).convergenza;
ok('sterzando a sinistra girano a sinistra entrambe le ruote', l > 0 && r > 0, `sinistra ${f(l)}°, destra ${f(r)}°`);
ok('Ackermann: la ruota interna gira di più', l > r); { const cot = 1 / Math.tan(r * D) - 1 / Math.tan(l * D); console.log('     correzione di Ackermann: ' + f(cot / (AUTO.carreggiata / AUTO.passo) * 100, 0) + '%'); }
sez('Regolazione dei registri');
{ const a = new Angolo(AUTO.ant, 1, N.ant, AUTO.raggio).regola({ campanatura: -2.5, convergenza: -1, incidenza: 2 }).risolvi(0); ok('il regolatore raggiunge i valori richiesti', Math.abs(a.campanatura + 2.5) < 1e-4 && Math.abs(a.convergenza + 1) < 1e-4 && Math.abs(a.incidenza - 2) < 1e-4); }
fine();
