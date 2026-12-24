let ko = 0, n = 0; export const sez = t => console.log('\n== ' + t);
export const ok = (t, c, d = '') => { n++; if (!c) ko++; console.log(`${c ? 'ok ' : 'NO '} ${t}${d ? ' - ' + d : ''}`); };
export const fine = () => { console.log(`\n${n - ko} su ${n} prove superate`); process.exitCode = ko ? 1 : 0; };
