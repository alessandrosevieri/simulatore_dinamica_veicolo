// Traduce i numeri della prova in frasi. Ogni frase dipende da un valore calcolato.
const n = (x, d = 1) => (Math.abs(x) < .5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−');
export function frasi(run) {
  const e = run.esito, o = run.opz, f = [];
  if (run.veicolo === 'auto') {
    if (run.tipo === 'frenata') {
      const d = e.devRett; f.push(Math.abs(d) < .08 ? 'Con il volante dritto l\'auto va dritta.' : `Con il volante dritto l'auto <b>tira a ${d > 0 ? 'sinistra' : 'destra'}</b>: si sposta di ${n(Math.abs(d))} m prima ancora di frenare.`);
      f.push(`Si ferma in <b>${n(e.spazio)} m</b> con una decelerazione massima di ${n(e.dec, 2)} g.${e.dec < o.dec - .06 ? ' Ha chiesto di più, ma l\'aderenza non basta.' : ''}`); f.push(`Il muso si abbassa: beccheggio di ${n(e.beccheggio)}°. Il carico passa alle ruote anteriori.`);
    }
    if (run.tipo === 'curva') {
      const k = e.derivaA - e.derivaP; if (e.largo > 1.5) f.push(`<b>Le ruote anteriori non tengono</b>: l'auto allarga la curva di ${n(e.largo)} m. È sottosterzo al limite di aderenza.`); else f.push(`Tiene la curva a ${n(e.v, 0)} km/h con ${n(e.ay, 2)} g laterali.`);
      f.push(`Deriva (angolo tra dove guarda la gomma e dove va): davanti ${n(e.derivaA)}°, dietro ${n(e.derivaP)}°. Comportamento <b>${k > .2 ? 'sottosterzante' : k < -.2 ? 'sovrasterzante' : 'neutro'}</b>.`); f.push(`Rollio di ${n(e.rollio)}°: si caricano le ruote esterne, cioè le destre.`); if (e.giro) f.push('<b>La coda è partita</b>: l\'auto va in testacoda.');
    }
    if (run.tipo === 'dosso') { const m = Math.max(...e.emax), i = e.emax.indexOf(m); f.push(e.tampone ? `<b>Colpo di fine corsa</b> sulla ruota ${['anteriore sinistra', 'anteriore destra', 'posteriore sinistra', 'posteriore destra'][i]}: la sospensione ha usato tutta la corsa e ha toccato il tampone.` : `Nessun tampone toccato: compressione massima ${n(m, 0)} mm.`); f.push(`Dopo il dosso la scocca si calma in ${n(e.smorza)} s.${e.smorza > 1.6 ? ' È troppo: gli ammortizzatori frenano poco.' : ''}`); if (e.staccata) f.push('Una ruota si stacca da terra per un attimo.'); }
    if (run.tipo !== 'dosso') { const u = e.usura, q = [0, 1, 2, 3].map(i => Math.max(...u[i])), w = Math.max(...q), i = q.indexOf(w); f.push(w > 1.6 ? `Consumo gomme: ruote ${i < 2 ? 'anteriori' : 'posteriori'} circa <b>${n(w)} volte</b> il normale sul bordo ${u[i][0] > u[i][1] ? 'interno' : 'esterno'} (stima).` : 'Consumo delle gomme regolare.'); }
  } else {
    if (run.tipo === 'frenata') { f.push(`Si ferma in <b>${n(e.spazio)} m</b> (${n(e.dec, 2)} g).`); f.push(`La forcella affonda di ${n(e.affonda, 0)} mm e l'avancorsa scende da ${n(e.avancorsa0, 0)} a <b>${n(e.avancorsaMin, 0)} mm</b>.${e.fondo[0] ? ' <b>La forcella arriva a fondo corsa.</b>' : ''}`); f.push(e.caduta ? '<b>La moto si ribalta in avanti.</b>' : e.alza ? '<b>La ruota posteriore si solleva</b> (stoppie).' : `Sulla ruota posteriore restano ${n(e.dietro, 0)} kg.`); }
    if (run.tipo === 'curva') { if (e.caduta) f.push('<b>La moto perde aderenza e scivola</b>: per questa velocità serve più attrito di quanto ne ha la gomma.'); else f.push(`Piega di <b>${n(e.piega)}°</b> a ${n(e.ay, 2)} g. Il calcolo semplice, senza la larghezza delle gomme, dà ${n(e.teorica)}°.`); f.push(e.tocca ? `<b>La pedana tocca l'asfalto</b> a ${n(e.tocca.piega)}° di piega.` : `La pedana non tocca: il limite è ${n(e.limite)}°.`); f.push(`Controsterzo: per piegare a sinistra lo sterzo va prima a destra di ${n(Math.abs(e.controsterzo), 2)}°.`); }
    if (run.tipo === 'dosso') { f.push(e.impacco > 9 ? `<b>La sospensione posteriore si impacchetta</b>: all'ultimo dosso lavora ${n(e.impacco, 0)} mm più in basso di quando è ferma.` : `La sospensione posteriore recupera tra un dosso e l'altro (${n(e.impacco, 0)} mm).`); f.push(`La ruota posteriore resta staccata da terra per il ${n(e.stacco, 0)}% del tratto.`); if (e.fondo[1]) f.push('Dietro arriva a fondo corsa.'); }
  }
  return f;
}
/** righe del confronto tra due prove dello stesso tipo */
export function confronto(a, b) {
  const V = { auto: { frenata: [['Deviazione', e => Math.abs(e.devRett), 'm', 2], ['Spazio di frenata', e => e.spazio, 'm'], ['Beccheggio', e => e.beccheggio, '°']], curva: [['Allargamento', e => Math.max(0, e.largo), 'm'], ['Rollio', e => e.rollio, '°'], ['Deriva ant.', e => e.derivaA, '°'], ['Deriva post.', e => e.derivaP, '°']], dosso: [['Compressione massima', e => Math.max(...e.emax), 'mm', 0], ['Tempo per calmarsi', e => e.smorza, 's']] }, moto: { frenata: [['Spazio di frenata', e => e.spazio, 'm'], ['Affondamento', e => e.affonda, 'mm', 0], ['Avancorsa minima', e => e.avancorsaMin, 'mm', 0]], curva: [['Piega', e => e.piega, '°'], ['Piega limite', e => e.limite, '°']], dosso: [['Impacchettamento', e => e.impacco, 'mm', 0], ['Ruota staccata', e => e.stacco, '%', 0]] } }[a.veicolo][a.tipo];
  return V.map(([t, f, u, d]) => [t, n(f(a.esito), d ?? 1) + ' ' + u, n(f(b.esito), d ?? 1) + ' ' + u]);
}
