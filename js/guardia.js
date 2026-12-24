// GUARDIA: durante la prova del docente si accorge se lo studente esce dalla schermata.
// Un sito non può impedire di uscire: può vederlo, coprire la prova, contare le uscite e avvisare chi la gestisce.
import { esce, rientra } from './prova.js';
export const TOLLERANZA = { schermo: 10000, altro: 2000 };   // millisecondi prima che un'uscita conti
const MOTIVO = { scheda: 'scheda o app cambiata', finestra: 'altra finestra', schermo: 'schermo intero chiuso' };

export class Guardia {
  /** attiva() dice se la prova è in corso; prova() la restituisce; mostra(stato) disegna la copertura; contata() dopo ogni uscita */
  constructor({ attiva, prova, mostra, contata }) {
    Object.assign(this, { attiva, prova, mostra, contata }); this.via = null; this.intero = false; this.attesa = false; const c = () => this.controlla();
    document.addEventListener('visibilitychange', c); document.addEventListener('fullscreenchange', c); addEventListener('blur', c); addEventListener('focus', c); setInterval(c, 250);
    addEventListener('beforeunload', e => { if (this.attiva() && !this.prova().docente) { e.preventDefault(); e.returnValue = ''; } });
  }
  /** va chiamata da un clic: i browser aprono lo schermo intero solo così */
  async schermoIntero() { this.intero = false; const e = document.documentElement; if (!e.requestFullscreen) return; try { await e.requestFullscreen(); this.intero = true; navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {}); } catch { /* telefono o pagina incorporata: si continua senza */ } }
  libera() { this.via = null; this.attesa = false; this.intero = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); this.mostra(null); }
  fuori() { return document.hidden ? 'scheda' : !document.hasFocus() ? 'finestra' : this.intero && !document.fullscreenElement ? 'schermo' : null; }
  controlla(ora = Date.now()) {
    if (!this.attiva()) { if (this.via || this.attesa) { this.via = null; this.attesa = false; this.mostra(null); } return; }
    const f = this.fuori(), p = this.prova(), tipo = x => x === 'schermo' ? 'schermo' : 'altro';
    if (this.via && (!f || tipo(f) !== tipo(this.via.f))) { if (this.via.contata) { rientra(p, ora); this.attesa = true; } this.via = null; if (!f) this.mostra(this.attesa ? 'contata' : null); }
    if (f && !this.via) { this.via = { f, t: ora, contata: false }; this.mostra(f === 'schermo' && !this.attesa ? 'schermo' : this.attesa ? 'contata' : 'fuori'); }
    if (this.via && f === 'scheda') this.via.f = f;   // prima si perde la finestra, poi si vede che è cambiata la scheda
    if (this.via && !this.via.contata && !(this.attesa && this.via.f === 'schermo') && ora - this.via.t >= TOLLERANZA[tipo(this.via.f)]) { this.via.contata = true; esce(p, MOTIVO[this.via.f], this.via.t); this.attesa = true; this.mostra('contata'); }
    if (this.via?.contata) this.contata();
  }
  /** lo studente ha premuto «Torna alla prova» */
  async torna() { const serve = this.intero || this.riprende; this.riprende = false; if (serve && !document.fullscreenElement) await this.schermoIntero(); this.attesa = false; if (this.via?.contata) rientra(this.prova(), Date.now()); this.via = null; this.mostra(null); }
}
