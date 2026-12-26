// DOVE ARRIVANO LE SEGNALAZIONI. Un foglio Google riempito da un programma Apps Script: ogni app ha il suo.
// L'indirizzo serve solo ad aggiungere righe: da qui il foglio non si può leggere.
export const VERSIONE = '2026-12-26.3';   // da cambiare a ogni aggiornamento dell'app
const SITO = 'alessandrosevieri.github.io', INDIRIZZO = 'https://script.google.com/macros/s/AKfycbwm_VRI2Hls9gDpNifmC0kuT9_es8sVSNGKz5S5tNUVs5mwdpd7sveIRWIbFN8-YBPoHw/exec';
/** il foglio vero si usa solo dal sito vero. Sul computer di prova l'indirizzo è finto; altrove non si invia niente */
export const foglioPer = host => host === SITO ? INDIRIZZO : ['localhost', '127.0.0.1'].includes(host) ? '/foglio-prova' : '';
export const FOGLIO = foglioPer(globalThis.location?.hostname);
