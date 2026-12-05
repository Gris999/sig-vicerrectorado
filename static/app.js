// ¿Dónde queda? · Oficinas del Vicerrectorado (1) — Grupo 4 · SIG INF442-SA
'use strict';

// ---------------------------------------------------------------- simbología (una sola fuente para mapa y leyenda)
// Colores institucionales UAGRM (uagrm.edu.bo): granate #880000, azul #00338D, verde #00843D, sobre base clara
const SIM = {
  oficina:  { DESPACHO: ['#880000', 'Autoridad (Vicerrectorado)'], DIRECCION: ['#00338d', 'Dirección / departamento'], ATENCION: ['#00843d', 'Atención al público (trámites)'] },
  punto:    { entrada: ['#5b6b8c', 'Entrada / portón'], extintor: ['#c5221f', 'Extintor'], servicio: ['#6b7686', 'Servicio: baño, comida, salud…'] },
  via:      { via_interna: ['#a7b0c0', 'Vía interna', 2.4], sendero: ['#b9c0cc', 'Sendero peatonal', 1.2], escalera: ['#a7b0c0', 'Escalera', 2] },
  edificio: { ADMINISTRATIVO: ['#880000', 'Edificio con oficinas del Vicerrectorado'], SERVICIO: ['#b8bfcc', 'Edificio de servicios'], ACADEMICO: ['#c9ced8', 'Otros edificios / módulos'] },
  zona:     { campus: ['#880000', 'Límite de la Ciudad Universitaria'], cancha: ['#bcd9c4', 'Cancha'], jardin: ['#d3e6d3', 'Jardín / área verde'], parqueo: ['#e2e4e9', 'Parqueo'] },
};
const etiqueta = p => p.nombre.replace(/^(Departamento|Dirección|Oficina)( General)? de /, '').replace(/ \(.*\)$/, '').split(',')[0];
const color = (grupo, k) => (SIM[grupo][k] || ['#888'])[0];
const corto = p => (p.sigla || p.nombre.replace(/\s*\(.*\)\s*/g, '').replace(/^(Departamento|Dirección|Oficina)( General)? de /, '').split(/[ ,]+/).filter(w => w.length > 2).map(w => w[0]).join('')).slice(0, 5).toUpperCase();
const MARCAS = {};
let MISMO_PUNTO = {};
const MOVIL = () => innerWidth <= 640;
const SIN_MOV = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Espacio que tapa la interfaz, para encuadrar el mapa en la parte visible
function margenes() {
  if (MOVIL()) return { tl: [16, 120], br: [16, $('panel').getBoundingClientRect().height + 16] };
  const t = document.getElementById('tablero'), der = t && getComputedStyle(t).display !== 'none' ? innerWidth - t.getBoundingClientRect().left + 16 : 24;
  return { tl: [$('panel').getBoundingClientRect().right + 24, 24], br: [der, 24] };
}
function irA(latlng, zoom) { SIN_MOV ? mapa.setView(latlng, zoom) : mapa.flyTo(latlng, zoom, { duration: .6 }); }
// Muestra un resultado en el mapa: en celular baja la hoja a la mitad para que se vea, y no acerca de más
function verEnMapa(b) {
  if (MOVIL() && typeof altoHoja === 'function') altoHoja(PARADAS()[1]);
  requestAnimationFrame(() => { const m = margenes(); mapa.fitBounds(b, { paddingTopLeft: m.tl, paddingBottomRight: m.br, maxZoom: 18 }); });
}
// Centra un punto en la parte del mapa que no tapa el panel
function centrar(latlng, metros = 140) {
  const m = margenes(), b = L.latLng(latlng).toBounds(metros);
  SIN_MOV ? mapa.fitBounds(b, { paddingTopLeft: m.tl, paddingBottomRight: m.br, maxZoom: 18 })
          : mapa.flyToBounds(b, { paddingTopLeft: m.tl, paddingBottomRight: m.br, maxZoom: 18, duration: .6 });
}
// Íconos Maki de Mapbox (github.com/mapbox/maki, CC0-1.0): [viewBox, path]
const MAKI = {"bicycle":["0 0 15 15"," M7.5,2c-0.6761-0.01-0.6761,1.0096,0,1H9v1.2656l-2.8027,2.334L5.2226,4H5.5c0.6761,0.01,0.6761-1.0096,0-1h-2 c-0.6761-0.01-0.6761,1.0096,0,1h0.6523L5.043,6.375C4.5752,6.1424,4.0559,6,3.5,6C1.5729,6,0,7.5729,0,9.5S1.5729,13,3.5,13 S7,11.4271,7,9.5c0-0.6699-0.2003-1.2911-0.5293-1.8242L9.291,5.3262l0.4629,1.1602C8.7114,7.0937,8,8.2112,8,9.5 c0,1.9271,1.5729,3.5,3.5,3.5S15,11.4271,15,9.5S13.4271,6,11.5,6c-0.2831,0-0.5544,0.0434-0.8184,0.1074L10,4.4023V2.5 c0-0.2761-0.2239-0.5-0.5-0.5H7.5z M3.5,7c0.5923,0,1.1276,0.2119,1.5547,0.5527l-1.875,1.5625 c-0.5109,0.4273,0.1278,1.1945,0.6406,0.7695l1.875-1.5625C5.8835,8.674,6,9.0711,6,9.5C6,10.8866,4.8866,12,3.5,12S1,10.8866,1,9.5 S2.1133,7,3.5,7L3.5,7z M11.5,7C12.8866,7,14,8.1134,14,9.5S12.8866,12,11.5,12S9,10.8866,9,9.5c0-0.877,0.4468-1.6421,1.125-2.0879 l0.9102,2.2734c0.246,0.6231,1.1804,0.2501,0.9297-0.3711l-0.9082-2.2695C11.2009,7.0193,11.3481,7,11.5,7L11.5,7z"],"communications-tower":["0 0 15 15","M11.8545,6.4336l-.4131-.2813a4.7623,4.7623,0,0,0,.2813-4.8779l-.0835-.1533L12.0747.875l.0908.167a5.2619,5.2619,0,0,1-.311,5.3916Zm1.1521,7.1316V14h-11v-.4348H4.4952L6.0439,6.4a.5.5,0,0,1,.4888-.3945h.7255V4.6014A1.14,1.14,0,0,1,6.3756,3.5a1.1568,1.1568,0,1,1,2.3136,0,1.14,1.14,0,0,1-.931,1.1112V6.0059h.7223A.5.5,0,0,1,8.9692,6.4l1.5478,7.1648ZM8.4543,8.751H6.5588L6.236,10.2441H8.777ZM6.1279,10.7441l-.3233,1.4952H9.2082l-.3231-1.4952ZM6.936,7.0059,6.6669,8.251H8.3463L8.0771,7.0059ZM5.5179,13.5652H9.4948l-.1786-.8259h-3.62ZM5.21,5.0137a2.7523,2.7523,0,0,1,.0161-3.0518L4.812,1.6826a3.25,3.25,0,0,0-.019,3.6065ZM10.7568,3.5a3.2433,3.2433,0,0,0-.5341-1.7861l-.418.2754a2.7517,2.7517,0,0,1-.0176,3.0488l.4141.2793A3.2341,3.2341,0,0,0,10.7568,3.5ZM3.5342,6.1182A4.7637,4.7637,0,0,1,3.3813,1.13L2.9478.88a5.2643,5.2643,0,0,0,.1694,5.5137Z"],"doctor":["0 0 15 15","M5.5,7C4.1193,7,3,5.8807,3,4.5l0,0v-2C3,2.2239,3.2239,2,3.5,2H4c0.2761,0,0.5-0.2239,0.5-0.5S4.2761,1,4,1H3.5 C2.6716,1,2,1.6716,2,2.5v2c0.0013,1.1466,0.5658,2.2195,1.51,2.87l0,0C4.4131,8.1662,4.9514,9.297,5,10.5C5,12.433,6.567,14,8.5,14 s3.5-1.567,3.5-3.5V9.93c1.0695-0.2761,1.7126-1.367,1.4365-2.4365C13.1603,6.424,12.0695,5.7809,11,6.057 C9.9305,6.3332,9.2874,7.424,9.5635,8.4935C9.7454,9.198,10.2955,9.7481,11,9.93v0.57c0,1.3807-1.1193,2.5-2.5,2.5S6,11.8807,6,10.5 c0.0511-1.2045,0.5932-2.3356,1.5-3.13l0,0C8.4404,6.7172,9.001,5.6448,9,4.5v-2C9,1.6716,8.3284,1,7.5,1H7 C6.7239,1,6.5,1.2239,6.5,1.5S6.7239,2,7,2h0.5C7.7761,2,8,2.2239,8,2.5v2l0,0C8,5.8807,6.8807,7,5.5,7 M11.5,9 c-0.5523,0-1-0.4477-1-1s0.4477-1,1-1s1,0.4477,1,1S12.0523,9,11.5,9z"],"entrance":["0 0 15 15","m8 6.5v-1c0-.26522-.10536-.51957-.29289-.70711-.18754-.18753-.44189-.29289-.70711-.29289s-.51957.10536-.70711.29289c-.18753.18754-.29289.44189-.29289.70711v3zm-2-3.5c0-.19778.05865-.39112.16853-.55557s.26606-.29262.44879-.36831c.18272-.07569.38379-.09549.57777-.0569.19398.03858.37216.13382.51202.27367.13985.13986.23509.31804.27368.51202.03858.19398.01878.39505-.05691.57777-.07569.18273-.20386.33891-.36831.44879s-.35779.16853-.55557.16853c-.26522 0-.51957-.10536-.70711-.29289-.18753-.18754-.29289-.44189-.29289-.70711zm9 3c0 .26522-.1054.51957-.2929.70711-.1875.18753-.4419.29289-.7071.29289h-1.58c-.1316-.00076-.2621.02446-.3839.07423-.1218.04976-.2327.12309-.3261.21577l-5.42 5.42c-.18626.1847-.43766.2889-.7.29h-2.59c-.26522 0-.51957-.1054-.70711-.2929-.18753-.1875-.29289-.4419-.29289-.7071s.10536-.5196.29289-.7071c.18754-.1875.44189-.2929.70711-.2929h1.59c.26234-.0011.51374-.1053.7-.29l5.42-5.42c.0934-.09268.2043-.16601.3261-.21577.1218-.04977.2523-.07499.3839-.07423h2.58c.2652 0 .5196.10536.7071.29289.1875.18754.2929.44189.2929.70711z"],"fast-food":["0 0 15 15","M14,8c0,0.5523-0.4477,1-1,1H2C1.4477,9,1,8.5523,1,8s0.4477-1,1-1h11C13.5523,7,14,7.4477,14,8z M3.5,10H2 c0,1.6569,1.3431,3,3,3h5c1.6569,0,3-1.3431,3-3H3.5z M3,6H2V4c0-1.1046,0.8954-2,2-2h7c1.1046,0,2,0.8954,2,2v2H3z M11,4.5 C11,4.7761,11.2239,5,11.5,5S12,4.7761,12,4.5S11.7761,4,11.5,4S11,4.2239,11,4.5z M9,3.5C9,3.7761,9.2239,4,9.5,4S10,3.7761,10,3.5 S9.7761,3,9.5,3S9,3.2239,9,3.5z M7,4.5C7,4.7761,7.2239,5,7.5,5S8,4.7761,8,4.5S7.7761,4,7.5,4S7,4.2239,7,4.5z M5,3.5 C5,3.7761,5.2239,4,5.5,4S6,3.7761,6,3.5S5.7761,3,5.5,3S5,3.2239,5,3.5z M3,4.5C3,4.7761,3.2239,5,3.5,5S4,4.7761,4,4.5 S3.7761,4,3.5,4S3,4.2239,3,4.5z"],"fire-station":["0 0 15 15","M7.5 14C11.0899 14 14 11 14 7.50003C14 4.5 11.5 2 11.5 2L10.5 5.5L7.5 1L4.5 5.5L3.5 2C3.5 2 1 4.5 1 7.50003C1 11 3.91015 14 7.5 14ZM7.5 12.5C6.11929 12.5 5 11.3807 5 10C5 8.61929 7.5 5.5 7.5 5.5C7.5 5.5 10 8.61929 10 10C10 11.3807 8.88071 12.5 7.5 12.5Z"],"information":["0 0 15 15","M7.5,1 C6.7,1,6,1.7,6,2.5S6.7,4,7.5,4S9,3.3,9,2.5S8.3,1,7.5,1z M4,5v1c0,0,2,0,2,2v2c0,2-2,2-2,2v1h7v-1c0,0-2,0-2-2V6c0-0.5-0.5-1-1-1H4 z"],"library":["0 0 15 15","M1.0819,9.9388C0.9871,9.867,1.0007,9.7479,1.0007,9.7479L1.5259,3.5c0,0,0.0082-0.0688,0.0388-0.104 C1.584,3.374,1.6084,3.342,1.6544,3.3232C2.1826,3.1072,5.0537,1.5519,6.5,3c0.2397,0.2777,0.4999,0.6876,0.4999,1v5.2879 c0,0,0.0062,0.1122-0.0953,0.1801c-0.0239,0.016-0.124,0.0616-0.242,0.0026c-2.2253-1.1134-4.711,0.1546-5.3381,0.4871 C1.1987,10.0244,1.1006,9.9531,1.0819,9.9388z M13.6754,9.9577c-0.6271-0.3325-3.1128-1.6005-5.3381-0.4871 c-0.118,0.059-0.2181,0.0134-0.242-0.0026C7.9939,9.4001,8.0001,9.2879,8.0001,9.2879V4c0-0.3124,0.2602-0.7223,0.4999-1 c1.4463-1.4481,4.2991,0.1071,4.8273,0.3232c0.046,0.0188,0.0704,0.0508,0.0897,0.0728C13.4476,3.4312,13.4558,3.5,13.4558,3.5 l0.5435,6.2479c0,0,0.0136,0.1191-0.0812,0.1909C13.8994,9.9531,13.8013,10.0244,13.6754,9.9577z M8.8647,12.6863 c0.0352-0.0085,0.0964-0.0443,0.1179-0.0775c0.0236-0.0364,0.0378-0.0617,0.0423-0.1088c0.0495-0.9379,1.6245-1.8119,4.6477-0.0298 c0.0775,0.0441,0.1666,0.0396,0.2425-0.0155C14.0014,12.392,14,12.2859,14,12.2859v-0.5542c0,0,0.0003-0.0764-0.0272-0.1184 c-0.0205-0.0312-0.0476-0.0643-0.0926-0.0858c-2.0254-1.3145-4.5858-1.8972-5.8854-0.1592 c-0.0181,0.0423-0.0353,0.0613-0.0728,0.0905C7.8654,11.5028,7.7964,11.5,7.7964,11.5H7.2109c0,0-0.069,0.0028-0.1256-0.0412 c-0.0375-0.0292-0.0547-0.0482-0.0728-0.0905c-1.2996-1.738-3.86-1.1828-5.8854,0.1317c-0.045,0.0215-0.0721,0.0546-0.0926,0.0858 c-0.0275,0.042-0.0272,0.1184-0.0272,0.1184v0.5542c0,0-0.0014,0.1061,0.0849,0.1688c0.0759,0.0551,0.165,0.0596,0.2425,0.0155 c3.0232-1.7821,4.5982-0.8806,4.6477,0.0573c0.0045,0.0471,0.0187,0.0724,0.0423,0.1088c0.0215,0.0332,0.0827,0.069,0.1179,0.0775 C6.8645,12.8656,7.9112,12.9363,8.8647,12.6863z"],"marker":["0 0 15 15","M7.5 1C5.42312 1 3 2.2883 3 5.56759C3 7.79276 6.46156 12.7117 7.5 14C8.42309 12.7117 12 7.90993 12 5.56759C12 2.2883 9.57688 1 7.5 1Z"],"playground":["0 0 15 15","m3.00002 1.15c.2091-.8016 1.0284-1.2819 1.83-1.0729s1.2819 1.0284 1.0729 1.83c-.2003.7681-.9643 1.2471-1.7429 1.0929-.8126-.161-1.3409-.9502-1.18-1.7629.0058-.0292.0125-.0583.02-.0871zm10.99998 11.17c.1032.5426-.2531 1.066-.7956 1.1692-.0015.0003-.0029.0006-.0044.0008-.4252.086-.8574-.1119-1.07-.49l-1.68-3.37-1.44998.29-.22.08h-.06v2.15l.62-.15h.14c.2871.0054.5155.2425.5101.5297-.0039.2064-.1295.391-.3201.4703l-5 1c-.0563.0095-.1137.0095-.17 0-.2872 0-.52-.2328-.52-.52 0-.2099.1262-.3993.32-.48l4.15-.83v-2.17l-3.22.58c-.164.0423-.336.0423-.5 0-.3394-.0867-.6088-.3446-.71-.68h-.02l-1-4.07c-.0312-.1416-.0312-.2884 0-.43.0936-.387.4078-.6815.8-.75l4.7-.52v-4.13h.22v4.1h.06l.22-.02.4-.08h.21c.2673.0643.43258.3323.37.6-.0439.235-.251.4041-.49.4l-.49.08h-.22-.06v2.86h.06l.22-.06 1.80998-.36c.4275-.0352.8299.2062 1 .6l2 3.94c.077.0758.1411.1636.19.26zm-5.49998-7.19-2.5.27.74 2.94 1.76-.34z"],"restaurant":["0 0 15 15","M3.5,0l-1,5.5c-0.1464,0.805,1.7815,1.181,1.75,2L4,14c-0.0384,0.9993,1,1,1,1s1.0384-0.0007,1-1L5.75,7.5 c-0.0314-0.8176,1.7334-1.1808,1.75-2L6.5,0H6l0.25,4L5.5,4.5L5.25,0h-0.5L4.5,4.5L3.75,4L4,0H3.5z M12,0 c-0.7364,0-1.9642,0.6549-2.4551,1.6367C9.1358,2.3731,9,4.0182,9,5v2.5c0,0.8182,1.0909,1,1.5,1L10,14c-0.0905,0.9959,1,1,1,1 s1,0,1-1V0z"],"scooter":["0 0 15 15","M4.908,12a1.5,1.5,0,1,1-2.816,0Zm8.65-6C13.539,6,13,6,13,6V3h.351a.282.282,0,0,0,.223-.148l.268-.536a.334.334,0,0,0,.009-.066A.25.25,0,0,0,13.6,2H13V1.7a.215.215,0,0,0-.2-.2H9.25a.25.25,0,0,0,0,.5H12V6.6L7.6,10H6V7.5A.5.5,0,0,0,5.5,7H5V5H6.75a.25.25,0,0,0,0-.5L2.266,4.034c-.006,0-.01-.007-.016-.007a.25.25,0,0,0-.25.25V4.75A.25.25,0,0,0,2.25,5H3V7H2.5A1.538,1.538,0,0,0,1,8.5v2a.472.472,0,0,0,.442.5C1.461,11,7.5,11,7.5,11L10,10h3.5a.472.472,0,0,0,.5-.442C14,9.539,14,6.5,14,6.5A.472.472,0,0,0,13.558,6ZM12.5,11A1.5,1.5,0,1,0,14,12.5,1.538,1.538,0,0,0,12.5,11Z"],"shelter":["0 0 15 15","M13 2L1 6V8L2 7.66667V13H12V11H4V7L13 4V2Z"],"shop":["0 0 15 15","m13.33 5h-1.83l-.39-2.33c-.1601-.7182-.7017-1.2905-1.41-1.49-.3493-.1124-.7131-.173-1.08-.18h-2.24c-.3669.007-.7307.0676-1.08.18-.7083.1995-1.2499.7718-1.41 1.49l-.39 2.33h-1.83c-.2761-.0017-.5013.2208-.503.497-.0003.0519.0074.1035.023.153l1.88 6.3c.1964.6246.7753 1.0496 1.43 1.05h6c.651-.0047 1.2247-.4289 1.42-1.05l1.88-6.3c.0829-.2634-.0635-.5441-.3269-.627-.0463-.0146-.0945-.0223-.1431-.023zm-8.81 0 .36-2.17c.0807-.3625.3736-.6395.74-.7.2463-.0776.5019-.1213.76-.13h2.24c.2614.0078.5205.0515.77.13.3664.0605.6593.3375.74.7l.35 2.17h-6z"],"theatre":["0 0 15 15","M2,1c0,0-1,0-1,1v5.1582C1,8.8885,1.354,11,4.5,11H5V8L2.5,9c0,0,0-2.5,2.5-2.5V5 c0-0.7078,0.0868-1.3209,0.5-1.7754C5.8815,2.805,6.5046,1.9674,8.1562,2.7539L9,3.3027V2c0,0,0-1-1-1C7.2922,1,6.0224,2,5,2 S2.7865,1,2,1z M3,3c0.5523,0,1,0.4477,1,1S3.5523,5,3,5S2,4.5523,2,4S2.4477,3,3,3z M7,4c0,0-1,0-1,1v5c0,2,1,4,4,4s4-2,4-4V5 c0-1-1-1-1-1c-0.7078,0-1.9776,1-3,1S7.7865,4,7,4z M8,6c0.5523,0,1,0.4477,1,1S8.5523,8,8,8S7,7.5523,7,7S7.4477,6,8,6z M12,6 c0.5523,0,1,0.4477,1,1s-0.4477,1-1,1s-1-0.4477-1-1S11.4477,6,12,6z M7.5,10H10h2.5c0,0,0,2.5-2.5,2.5S7.5,10,7.5,10z"],"toilet":["0 0 15 15","M3 1.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0ZM11.5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM3.29 4a1 1 0 0 0-.868.504L.566 7.752a.5.5 0 1 0 .868.496l1.412-2.472A345.048 345.048 0 0 0 1 11h2v2.5a.5.5 0 0 0 1 0V11h1v2.5a.5.5 0 0 0 1 0V11h2L6.103 5.687l1.463 2.561a.5.5 0 1 0 .868-.496L6.578 4.504A1 1 0 0 0 5.71 4H3.29ZM9 4.5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-1 0v4a.5.5 0 0 1-1 0v-4h-1v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 1-1 0v-5Z"],"veterinary":["0 0 15 15","M7.5,6c-2.5,0-3,2.28-3,3.47h0a6.149,6.149,0,0,0-1.7.89,2,2,0,0,0-.4,2.78,2.06,2.06,0,0,0,2.8.4,4,4,0,0,1,2.3-.69,4,4,0,0,1,2.3.69,2,2,0,0,0,2.8-.3,1.929,1.929,0,0,0-.226-2.72c-.024-.021-.049-.041-.074-.06l-.1-.1a8.992,8.992,0,0,0-1.7-.89h0C10.5,8.29,10,6,7.5,6ZM2.08,4.3a1.58,1.58,0,0,0-.76,2A1.52,1.52,0,0,0,2.93,7.7a1.58,1.58,0,0,0,.76-2A1.52,1.52,0,0,0,2.08,4.3Zm10.85,0a1.58,1.58,0,0,1,.76,2,1.52,1.52,0,0,1-1.61,1.4,1.58,1.58,0,0,1-.76-2A1.52,1.52,0,0,1,12.93,4.3Zm-7.85-3c-.68.09-1,.94-.76,1.87A1.77,1.77,0,0,0,5.93,4.7c.68-.09,1-.94.76-1.87A1.77,1.77,0,0,0,5.08,1.3Zm4.85,0c.68.09,1,.94.76,1.87A1.77,1.77,0,0,1,9.07,4.7c-.68-.08-1-.94-.76-1.87A1.769,1.769,0,0,1,9.93,1.3Z"]};
const glifo = (n, t = 14) => { const [vb, d] = MAKI[n] || MAKI.marker; return `<svg viewBox="${vb}" width="${t}" height="${t}" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`; };
// Ícono por tipo de servicio: círculo del color de su categoría con glifo blanco (como los POI de Google Maps)
const ICONO = { 'Baños': 'toilet', 'Comedor / restaurante': 'restaurant', 'Patio de comidas': 'restaurant', 'Kiosco': 'fast-food',
  'Consultorio médico': 'doctor', 'Biblioteca': 'library', 'Guardería': 'playground', 'Teatro / auditorio': 'theatre',
  'Fotocopiadora': 'shop', 'Parqueo de bicicletas': 'bicycle', 'Parqueo de motos': 'scooter', 'Veterinaria': 'veterinary',
  'Estudio (Canal/radio)': 'communications-tower', 'Ventanilla': 'information', 'Información': 'information', 'Recepción de recibos': 'shop', 'Ambiente interno': 'marker' };
const COLOR_ICONO = { restaurant: '#e8710a', 'fast-food': '#e8710a', doctor: '#d93025', veterinary: '#d93025', library: '#1a73e8',
  playground: '#1a73e8', theatre: '#9334e6', shop: '#5f6368', bicycle: '#12856f', scooter: '#12856f', 'communications-tower': '#9334e6',
  information: '#1a73e8', toilet: '#4c6b85', 'fire-station': '#c5221f', entrance: '#12856f', marker: '#5f6368' };
const colorIcono = p => COLOR_ICONO[iconoDe(p)] || '#5f6368';
const iconoDe = p => p.tipo === 'extintor' ? 'fire-station' : p.tipo === 'entrada' ? 'entrance' : (ICONO[p.subtipo] || 'marker');
function iconoPunto(p, dest = false) {
  if (p.tipo === 'entrada' && !dest) return L.divIcon({ className: '', iconSize: [10, 10], html: `<div class="ic-serv mini" style="--c:${color('punto', 'entrada')}"></div>` });
  return L.divIcon({ className: '', iconSize: [22, 22], html: `<div class="ic-serv${dest ? ' dest' : ''}" style="--c:${colorIcono(p)}">${glifo(iconoDe(p), 12)}</div>` });
}
function iconoPin(p, sel = false) {
  const c = color('oficina', p.clasificacion);
  return L.divIcon({ className: '', iconSize: [34, 42], iconAnchor: [17, 41], tooltipAnchor: [14, -26],
    html: `<div class="pin-of${sel ? ' sel' : ''}" style="--c:${c}"><i class="haz"></i><i class="base"></i><svg viewBox="0 0 34 42"><path d="M17 1.5C8.4 1.5 1.5 8.3 1.5 16.7 1.5 28 17 40.5 17 40.5s15.5-12.5 15.5-23.8C32.5 8.3 25.6 1.5 17 1.5z" fill="${c}" stroke="#fff" stroke-width="2"/></svg><i class="pt"></i></div>` });
}
let SELECCION = null;
function seleccionar(id) {
  if (SELECCION && MARCAS[SELECCION]) MARCAS[SELECCION].setIcon(iconoPin(MARCAS[SELECCION].feature.properties));
  SELECCION = id;
  if (id && MARCAS[id]) { MARCAS[id].setIcon(iconoPin(MARCAS[id].feature.properties, true)); MARCAS[id].setZIndexOffset(1000); }
  requestAnimationFrame(despejar);
}

// ---------------------------------------------------------------- iconos
const IC = {
  volver: 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z',
  chev: 'M8.6 16.6 13.2 12 8.6 7.4 10 6l6 6-6 6z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z',
  reloj: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7z',
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-2.7 0-8 1.3-8 4v2h16v-2c0-2.7-5.3-4-8-4z',
  tel: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z',
  correo: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z',
  web: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.4 1.1-2.8 1.9-4zM4.3 14a8 8 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h2.9c.3 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16zM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.3 6.7 8 8zm4 12c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.4-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6zm1.8-5.6a16.5 16.5 0 0 0 0-4h3.4a8 8 0 0 1 0 4z',
  caminar: 'M13.5 5.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3A7.3 7.3 0 0 0 19 13v-2a5 5 0 0 1-4.3-2.4l-1-1.6a2 2 0 0 0-1.7-1c-.3 0-.5.1-.8.1L6 8.3V13h2V9.6z',
  compartir: 'M18 16a3 3 0 0 0-2.4 1.2l-7-4a3 3 0 0 0 0-2.4l7-4A3 3 0 1 0 15 5c0 .2 0 .4.1.6l-7 4a3 3 0 1 0 0 4.8l7 4c-.1.2-.1.4-.1.6a3 3 0 1 0 3-3z',
  edificio: 'M12 7V3H2v18h20V7zM6 19H4v-2h2zm0-4H4v-2h2zm0-4H4V9h2zm0-4H4V5h2zm4 12H8v-2h2zm0-4H8v-2h2zm0-4H8V9h2zm0-4H8V5h2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8zm-2-8h-2v2h2zm0 4h-2v2h2z',
};
const svg = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const toast = msg => { const t = $('toast'); t.textContent = msg; t.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('ver'), 2200); };
// Sin internet: el mapa sigue con las capas del SIG guardadas (oficinas, edificios, senderos, zonas) y la ruta se calcula en el teléfono
addEventListener('offline', () => toast('Sin internet: el mapa usa los datos guardados del SIG'));
addEventListener('online', () => toast('De nuevo con internet'));

// ---------------------------------------------------------------- mapa base
const mapa = L.map('mapa', { zoomSnap: 0.5, zoomControl: false }).setView([-17.7765, -63.1945], 16);
L.control.zoom({ position: 'topleft', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
// Mapa base OSM atenuado con CSS para que resalten nuestras capas (sin claves de API)
const claro = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 22, maxNativeZoom: 19, className: 'base-suave', attribution: '© OpenStreetMap contributors' }).addTo(mapa);
const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 22, maxNativeZoom: 19, attribution: '© OpenStreetMap contributors' });
const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 22, maxNativeZoom: 19, attribution: 'Imágenes © Esri' });
L.control.scale({ imperial: false, maxWidth: 150 }).addTo(mapa);
const norte = L.control({ position: 'topleft' });
norte.onAdd = () => Object.assign(L.DomUtil.create('div', 'norte'), { innerHTML: '<div><svg viewBox="0 0 24 24"><path d="M12 2 5 20l7-4 7 4z"/></svg>N</div>', title: 'Norte' });
norte.addTo(mapa);
['load', 'resize'].forEach(ev => window.addEventListener(ev, () => mapa.invalidateSize()));

mapa.createPane('zonas').style.zIndex = 380;
mapa.createPane('edificios').style.zIndex = 390;
mapa.createPane('vias').style.zIndex = 395;
// Rendimiento: ~400 edificios y caminos se dibujan en un lienzo (canvas) en lugar de cientos de nodos SVG
const lienzoEdif = L.canvas({ pane: 'edificios', padding: .3 }), lienzoVias = L.canvas({ pane: 'vias', padding: .3 });

const capas = {
  zonas: L.geoJSON(null, {
    pane: 'zonas',
    style: f => f.properties.tipo === 'campus'
      ? { color: color('zona', 'campus'), weight: 2, dashArray: '6 6', fill: false, className: 'brillo-campus' }
      : { color: color('zona', f.properties.tipo), weight: .8, opacity: .8, fillColor: color('zona', f.properties.tipo), fillOpacity: .45 },
    onEachFeature: (f, l) => { if (f.properties.tipo !== 'campus') { l.bindTooltip(etiquetaZona(f.properties)); l.on('click', () => verContenido('zona', f)); } },
  }),
  edificios: L.geoJSON(null, {
    pane: 'edificios', renderer: lienzoEdif,
    style: f => ({ color: f.properties.uso === 'ADMINISTRATIVO' ? '#880000' : '#9aa3b2', weight: .8, opacity: .9, fillColor: color('edificio', f.properties.uso), fillOpacity: .85, className: f.properties.uso === 'ADMINISTRATIVO' ? 'brillo-edif' : '' }),
    onEachFeature: (f, l) => { l.bindTooltip(f.properties.nombre); l.on('click', () => verContenido('edificio', f)); },
  }),
  vias: L.geoJSON(null, {
    pane: 'vias', renderer: lienzoVias,
    style: f => { const [c, , w] = SIM.via[f.properties.tipo] || ['#999', '', 2]; return { color: c, weight: w, opacity: f.properties.tipo === 'sendero' ? .35 : .75, dashArray: f.properties.tipo === 'sendero' ? '2 4' : null, className: f.properties.tipo === 'via_interna' ? 'neon' : '' }; },
    onEachFeature: (f, l) => l.bindTooltip(`${SIM.via[f.properties.tipo]?.[1] || 'Vía'}${f.properties.nombre ? ': ' + f.properties.nombre : ''} · ${Math.round(f.properties.longitud_m)} m`),
  }),
  puntos: L.geoJSON(null, {
    pointToLayer: (f, ll) => L.marker(ll, { icon: iconoPunto(f.properties), title: nombrePunto(f.properties), keyboard: false }),
    onEachFeature: (f, l) => { l.bindTooltip(nombrePunto(f.properties), { direction: 'top', offset: [0, -12] }); l.on('click', () => verPunto(f)); },
  }),
  oficinas: L.geoJSON(null, {
    pointToLayer: (f, ll) => L.marker(ll, { icon: iconoPin(f.properties), riseOnHover: true, title: f.properties.nombre, keyboard: true }),
    onEachFeature: (f, l) => {
      // Oficinas en el mismo punto (p. ej. Títulos se atiende en Registro y Trámites): una sola etiqueta combinada
      const clave = f.geometry.coordinates.join(','), previa = MISMO_PUNTO[clave];
      if (previa) {
        previa.setTooltipContent(`${previa.getTooltip().getContent()} · ${etiqueta(f.properties)}`);
        l.bindTooltip(etiqueta(f.properties), { direction: 'right', className: 'lbl', offset: [2, 0] });
      } else {
        l.bindTooltip(etiqueta(f.properties), { permanent: true, direction: 'right', className: 'lbl lbl-' + f.properties.clasificacion, offset: [2, 0] });
        MISMO_PUNTO[clave] = l;
      }
      l.on('click', () => verOficina(f.properties.id)); MARCAS[f.properties.id] = l;
    },
  }),
};
const resaltado = L.layerGroup().addTo(mapa);
const etiquetasSegunZoom = () => {
  mapa.getContainer().classList.toggle('sin-etiquetas', mapa.getZoom() < 17);
  // Servicios y entradas son contexto: solo aparecen al acercarse, para que el mapa destaque las oficinas
  if (mapa.getZoom() >= 18) { if (!mapa.hasLayer(capas.puntos)) capas.puntos.addTo(mapa); }
  else if (mapa.hasLayer(capas.puntos)) mapa.removeLayer(capas.puntos);
};
mapa.on('zoomend', etiquetasSegunZoom);
// Colisión de marcadores (técnica de Leaflet.LayerGroup.Collision de MazeMap y labelgun de Geovation, como hacen
// Google/Apple Maps): se recorren las oficinas por prioridad; si un pin choca en pantalla con otro ya colocado se
// muestra como un punto pequeño, y si solo choca su etiqueta, se oculta la etiqueta. Al acercar, todo reaparece.
const PRIORIDAD = { DESPACHO: 0, ATENCION: 1, DIRECCION: 2 };   // el visitante busca sobre todo las de atención al público
function despejar() {
  const cajas = [], choca = b => cajas.some(c => b.x1 < c.x2 && b.x2 > c.x1 && b.y1 < c.y2 && b.y2 > c.y1);
  // los controles (zoom, capas, leyenda…) cuentan como obstáculos: ninguna etiqueta queda debajo de ellos
  const m = mapa.getContainer().getBoundingClientRect(), tam = mapa.getSize();
  // en computadora el panel y el tablero tapan el mapa; en celular la hoja se mueve, así que no cuenta
  [...mapa.getContainer().querySelectorAll('.leaflet-control'), ...(MOVIL() ? [] : document.querySelectorAll('#tablero .t-card, #panel'))].forEach(c => { const r = c.getBoundingClientRect();
    if (r.width) cajas.push({ x1: r.left - m.left - 4, x2: r.right - m.left + 4, y1: r.top - m.top - 4, y2: r.bottom - m.top + 4 }); });
  const fuera = b => b.x1 < 4 || b.y1 < 4 || b.x2 > tam.x - 4 || b.y2 > tam.y - 4;
  const ls = []; capas.oficinas.eachLayer(l => ls.push(l));
  const sel = l => l.getElement()?.querySelector('.pin-of.sel') ? -1 : 0;
  ls.sort((a, b) => sel(a) - sel(b) || (PRIORIDAD[a.feature.properties.clasificacion] ?? 3) - (PRIORIDAD[b.feature.properties.clasificacion] ?? 3));
  ls.forEach(l => {
    const el = l.getElement(), tt = l.getTooltip(), te = tt?.isOpen?.() ? tt.getElement() : null;
    if (!el) return;
    const p = mapa.latLngToContainerPoint(l.getLatLng());
    const pin = { x1: p.x - 15, x2: p.x + 15, y1: p.y - 40, y2: p.y };
    const compacto = choca(pin);
    el.classList.toggle('compacto', compacto);
    el.classList.remove('oculto');
    if (compacto) { const pt = { x1: p.x - 8, x2: p.x + 8, y1: p.y - 8, y2: p.y + 8 };
      if (choca(pt)) el.classList.add('oculto'); else cajas.push(pt); te?.classList.add('oculta'); return; }
    cajas.push(pin);
    if (!te) return;
    te.classList.remove('oculta');
    const w = te.offsetWidth, h = te.offsetHeight || 22;
    const lbl = { x1: p.x + 16, x2: p.x + 18 + w, y1: p.y - 26 - h / 2, y2: p.y - 26 + h / 2 };
    if (choca(lbl) || fuera(lbl) || mapa.getContainer().classList.contains('sin-etiquetas')) te.classList.add('oculta'); else cajas.push(lbl);
  });
  // servicios (baños, biblioteca…): se ocultan si chocan con una oficina o con otro ícono
  if (mapa.hasLayer(capas.puntos)) capas.puntos.eachLayer(l => {
    const el = l.getElement(); if (!el) return;
    const p = mapa.latLngToContainerPoint(l.getLatLng()), b = { x1: p.x - 12, x2: p.x + 12, y1: p.y - 12, y2: p.y + 12 };
    const c = choca(b); el.classList.toggle('oculto', c); if (!c) cajas.push(b);
  });
}
mapa.on('zoomend moveend', () => { mapa.getContainer().classList.remove('moviendo'); requestAnimationFrame(despejar); });
mapa.on('movestart zoomstart', () => mapa.getContainer().classList.add('moviendo'));
Object.values(capas).forEach(c => c.addTo(mapa));
const capasCtl = L.control.layers({ 'Mapa suave': claro, 'Mapa a color': osm, 'Satélite': sat }, {
  'Oficinas del Vicerrectorado': capas.oficinas, 'Entradas, extintores y servicios': capas.puntos,
  'Senderos y vías internas': capas.vias, 'Edificios': capas.edificios, 'Campus, canchas, jardines y parqueos': capas.zonas,
}, { collapsed: true }).addTo(mapa);
// Capas: se abre solo al tocar (no al pasar el cursor) y con títulos claros
{ const ct = capasCtl.getContainer();
  L.DomEvent.off(ct, { mouseenter: capasCtl._expandSafely || capasCtl.expand, mouseleave: capasCtl._collapse || capasCtl.collapse }, capasCtl);
  ct.querySelector('.leaflet-control-layers-base')?.insertAdjacentHTML('beforebegin', '<div class="capas-tit">Mapa de fondo</div>');
  ct.querySelector('.leaflet-control-layers-overlays')?.insertAdjacentHTML('beforebegin', '<div class="capas-tit">Capas del SIG</div>');
  // que el panel termine antes de la hoja de abajo (en el celular la tapaba)
  const ajustar = () => { const h = document.querySelector('.hoja'), r = ct.getBoundingClientRect();
    const fin = h && h.getBoundingClientRect().top > r.top ? h.getBoundingClientRect().top : innerHeight;
    ct.style.maxHeight = Math.max(160, fin - r.top - 10) + 'px'; };
  mapa.on('overlayadd baselayerchange', ajustar);
  ct.addEventListener('click', () => requestAnimationFrame(ajustar)); addEventListener('resize', ajustar);
  const t = ct.querySelector('.leaflet-control-layers-toggle'); t.title = 'Capas'; t.setAttribute('aria-label', 'Capas'); }

const leyenda = L.control({ position: 'topright' });
leyenda.onAdd = () => {
  const d = L.DomUtil.create('div', 'leyenda');
  const items = (g, cls) => Object.values(SIM[g]).map(([c, t]) => `<div><span class="sim ${cls}" style="${cls === 'ln' ? 'border-color' : 'background'}:${c}"></span>${t}</div>`).join('');
  d.innerHTML = `<details><summary>Leyenda</summary><div class="items"><b>Oficinas</b>${items('oficina', 'pt')}<b>Puntos de interés</b>${items('punto', 'pt')}<b>Caminos</b>${items('via', 'ln')}<b>Áreas</b>${items('edificio', 'pg')}${items('zona', 'pg')}<div style="margin-top:6px;color:#9ca3af">WGS 84 · EPSG:4326</div></div></details>`;
  L.DomEvent.disableScrollPropagation(d); L.DomEvent.disableClickPropagation(d);
  return d;
};
leyenda.addTo(mapa);

// ---------------------------------------------------------------- utilidades
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const m2 = v => v == null ? '—' : Math.round(v).toLocaleString('es-BO') + ' m²';
const mts = v => v == null ? '—' : (v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(v) + ' m');
const aPie = m => m == null ? '' : ` · ~${Math.max(1, Math.round(m / 80))} min a pie`;
const sinTilde = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nombrePunto = p => `${p.nombre || p.tipo}${p.subtipo && p.subtipo !== p.nombre ? ' (' + p.subtipo + ')' : ''}`;
let TOKEN = '', OFICINAS = [], PUNTOS = [];
try { TOKEN = sessionStorage.getItem('token') || ''; } catch (_) {}
async function api(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { 'Content-Type': 'application/json', 'X-Admin-Token': TOKEN, ...(opt.headers || {}) } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || r.status);
  return r.json();
}
const resultado = $('resultado');
function mostrar(html) {
  mostrarTab('inicio');
  $('portada').hidden = true;
  resultado.innerHTML = `<button class="volver" type="button">${svg('volver')}Volver</button>` + html;
  abrirHoja();
  // Cada sección de información es desplegable: la ficha se ve limpia y cada quien abre lo que necesita
  resultado.querySelectorAll('.ficha .seccion-f').forEach(sec => { const h = sec.querySelector(':scope > h3'); if (!h) return;
    const d = document.createElement('details'); d.className = sec.className + ' pleg';
    const s = document.createElement('summary'); s.innerHTML = h.innerHTML; h.remove(); d.append(s, ...sec.childNodes); sec.replaceWith(d); });
  resultado.querySelector('.volver').onclick = inicio;
  resultado.querySelectorAll('[data-oficina]').forEach(el => el.onclick = () => verOficina(+el.dataset.oficina));
  $('cuerpo').scrollTop = 0;
}
function inicio() {
  resultado.innerHTML = ''; $('portada').hidden = false; resaltado.clearLayers(); seleccionar(null);
  history.replaceState(null, '', location.pathname);
}
function etiquetaZona(p) { return `${SIM.zona[p.tipo]?.[1] || p.tipo}${p.nombre ? ': ' + p.nombre : ''}${p.detalle ? ' (' + p.detalle + ')' : ''} · ${m2(p.area_m2)}`; }
function marcar(lls, opts = {}) {
  resaltado.clearLayers();
  lls.forEach(ll => L.circleMarker(ll, { radius: 7, color: '#fff', weight: 0, fillColor: '#960018', fillOpacity: .2, interactive: false }).addTo(resaltado));
  if (lls.length && !opts.noZoom) verEnMapa(L.latLngBounds(lls).pad(.2));
}
const ll = f => [f.geometry.coordinates[1], f.geometry.coordinates[0]];

// Tarjeta corta (listas) y ficha completa (detalle)
function tarjeta(p) {
  const sub = p.tramites ? p.tramites.split(';')[0] : (p.funcion || '');
  return `<button class="tarjeta" type="button" data-oficina="${p.id}">
    <span class="pin" style="background:${color('oficina', p.clasificacion)};"></span>
    <span class="txt"><b>${esc(p.nombre)}</b><small>${esc(sub)}</small></span>
    ${p.distancia_m != null ? `<span class="dist">${mts(p.distancia_m)}</span>` : svg('chev', 'chev')}</button>`;
}
// Una o varias fotos (separadas por ';'): carrusel deslizable con indicador "1/3"
function galeria(fotos, nombre) {
  const fs = (fotos || '').split(';').map(x => x.trim()).filter(Boolean);
  if (!fs.length) return '';
  return `<figure class="galeria">${fs.length > 1 ? `<span class="cuenta">${fs.length} fotos · desliza</span>` : ''}<div class="pista">${fs.map((f, i) =>
    `<img src="${esc(f)}" alt="Foto ${i + 1} de ${esc(nombre)}" loading="lazy">`).join('')}</div></figure>`;
}
function ficha(p, cercanos = '') {
  const dato = (ic, k, v) => v ? `<li>${svg(ic)}<span><span class="k">${k}</span><span class="v">${v}</span></span></li>` : '';   // como Google Maps: un dato que no hay no se muestra
  const lista = p.tramites ? p.tramites.split(/;(?![^(]*\))/).map(t => t.trim()).filter(Boolean) : [];
  const fila = t => { const m = t.match(/^(.*?)\s*\((Bs [^)]*)\)$/); const n = m ? m[1] : t; return `<li><span>${esc(n.charAt(0).toUpperCase() + n.slice(1))}</span>${m ? `<b>${esc(m[2])}</b>` : ''}</li>`; };
  const VISIBLES = 99;   // la sección ya es desplegable
  const tramites = lista.length ? `<div class="seccion-f"><h3>¿Qué trámites hago aquí?${lista.length > 1 ? ` <small>${lista.length}</small>` : ''}</h3>
    <ul class="precios">${lista.slice(0, VISIBLES).map(fila).join('')}</ul>
    ${lista.length > VISIBLES ? `<details class="mas"><summary>Ver los ${lista.length} trámites</summary><ul class="precios">${lista.slice(VISIBLES).map(fila).join('')}</ul></details>` : ''}</div>` : '';
  const dir = p.metodo_captura?.match(/\((.*)\)/)?.[1];
  const donde = [p.edificio || (dir ? dir.replace(/,? ?\d+\.º piso$/, '') : ''), p.piso].filter(Boolean).map(esc).join(' · ');
  const superficie = p.edificio_area_m2 ? `<br><small>Superficie del edificio: ${m2(p.edificio_area_m2)} (calculada con ST_Area)</small>` : '';
  const ruta = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}&travelmode=walking`;
  const tipoC = color('oficina', p.clasificacion);
  return `<article class="ficha">
    <h2>${esc(p.nombre)}</h2>
    ${galeria(p.foto, p.nombre)}
    <div class="acciones">
      <button type="button" class="accion principal" id="btn-ruta" data-gmaps="${ruta}">${svg('caminar')}Cómo llegar</button>
      ${p.telefono ? `<a class="accion" href="tel:${esc(p.telefono.replace(/\s/g, ''))}">${svg('tel')}Llamar</a>` : ''}
      <button type="button" class="accion" id="btn-compartir">${svg('compartir')}Compartir</button>
    </div>
    ${p.funcion ? `<p class="desc">${esc(p.funcion)}</p>` : ''}
    <ul class="datos">
      ${dato('pin', 'Dónde', donde + superficie)}${dato('reloj', 'Horario de atención', esc(p.horario))}
      ${dato('persona', 'Responsable', esc([p.responsable, p.cargo_responsable].filter(Boolean).join(' · ')))}
      ${p.telefono ? dato('tel', 'Teléfono', `<a href="tel:${esc(p.telefono.replace(/\s/g, ''))}">${esc(p.telefono)}</a>`) : ''}
      ${p.email ? dato('correo', 'Correo', `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`) : ''}
      ${p.web ? dato('web', 'Sitio web', `<a href="${esc(p.web)}" target="_blank" rel="noopener">uagrm.edu.bo</a>`) : ''}
    </ul>
    ${p.indicaciones ? `<div class="seccion-f aviso"><h3>Ten en cuenta</h3><ul>${p.indicaciones.split(/\.\s+/).filter(Boolean).map(t => `<li>${esc(t.replace(/\.$/, ''))}.</li>`).join('')}</ul></div>` : ''}
    ${tramites}${cercanos}
    <div class="seccion-f"><details class="tec"><summary>Datos técnicos (SIG)</summary><dl>
      <dt>Código</dt><dd>${esc(p.codigo)}</dd><dt>Depende de</dt><dd>${esc(p.depende_de ? p.depende_de + ' › ' : '')}${esc(p.dependencia)}</dd>${p.nombre_alterno ? `<dt>También figura como</dt><dd>${esc(p.nombre_alterno)}</dd>` : ''}<dt>Clasificación</dt><dd>${esc(p.clasificacion_nombre)}</dd>
      <dt>Coordenadas</dt><dd>${p.lat}, ${p.lon} (WGS 84)</dd><dt>Precisión</dt><dd>±${p.precision_m ?? '?'} m</dd>
      <dt>Fuente</dt><dd>${esc(p.metodo_captura)}</dd><dt>Fecha</dt><dd>${esc(p.fecha_captura)}</dd>
      ${p.alcance === 'condicional' ? '<dt>Alcance</dt><dd>A confirmar con el docente</dd>' : ''}</dl></details></div>
  </article>`;
}

// ---------------------------------------------------------------- consultas
async function verOficina(id) {
  if (modoEdicion) return editarOficina(id);
  const [f, cerca] = await Promise.all([api(`/api/oficinas/${id}`), api(`/api/oficinas/${id}/servicios-cercanos?n=30`)]);
  const primero = t => cerca.features.find(x => x.properties.tipo === t || x.properties.subtipo === t);
  const items = [['entrada', glifo('entrance'), 'Entrada'], ['Baños', glifo('toilet'), 'Baño'], ['extintor', glifo('fire-station'), 'Extintor']].map(([t, e, n]) => {
    const x = primero(t);
    return x ? `<li data-accion="punto:${x.properties.id}" title="Ver en el mapa"><span class="e">${e}</span><b>${mts(x.properties.distancia_m)}</b>${n}</li>` : '';   // sin dato: no se muestra
  }).join('');
  const ps = puntosDe(f);
  mostrar(ficha(f.properties, (ps.length ? `<div class="seccion-f"><h3>Dentro de esta oficina</h3>${planoDentro(ps, f.properties.indicaciones)}</div>` : '') + `<div class="seccion-f"><h3>Lo más cercano a esta oficina</h3><ul class="cerca">${items}</ul></div>`));
  seleccionar(id); window.OFICINA_ACTUAL = f.properties;
  $('btn-ruta').onclick = () => trazarRuta(ll(f), f.properties.nombre, $('btn-ruta').dataset.gmaps);
  $('btn-compartir').onclick = async () => {
    const url = `${location.origin}${location.pathname}?oficina=${id}`;
    if (navigator.share) { try { await navigator.share({ title: f.properties.nombre, url }); return; } catch (_) {} }
    try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } catch (_) { prompt('Copia este enlace:', url); }
  };
  history.replaceState(null, '', `?oficina=${id}`);
  resaltado.clearLayers();
  if (!SIN_MOV) L.circleMarker(ll(f), { radius: 26, color: '#880000', weight: 1.5, fillColor: '#880000', fillOpacity: .08, className: 'halo', interactive: false }).addTo(resaltado);
  centrar(ll(f));
  // Sin líneas a baños/extintores: cruzaban edificios; lo más cercano se lista en la ficha (como Google Maps)
}

function listaOficinas(feats, titulo, extra = '') {
  if (!feats.length && !extra) {
    mostrar(`<div class="vacio"><span class="grande">🔍</span><b>Sin resultados</b><br>${esc(titulo)}<br><small>Prueba con "título", "becas", "kardex" o el nombre de la oficina.</small></div>`);
    resaltado.clearLayers(); return;
  }
  mostrar(`<div class="respuesta"><b>${esc(titulo)}</b>${feats.length ? ` · ${feats.length} oficina${feats.length > 1 ? 's' : ''}` : ''}</div>` + (feats.length ? `<div class="lista">${feats.map(f => tarjeta(f.properties)).join('')}</div>` : '') + extra);
  seleccionar(null);
  if (feats.length) marcar(feats.map(ll));
}

async function verContenido(capa, f) {
  if (modoDig) return;
  const r = await api(`/api/contenido/${capa}/${f.properties.id}`);
  const p = r.poligono;
  const clase = capa === 'edificio' ? (SIM.edificio[p.clase]?.[1] || p.clase) : (SIM.zona[p.clase]?.[1] || p.clase);
  let html = `<div class="respuesta"><b>${esc(p.nombre || clase)}</b><br><small>${esc(clase)} · superficie ${m2(p.area_m2)}</small></div>`;
  html += r.oficinas.features.length ? '<h4 class="titulo-seccion">Oficinas del Vicerrectorado aquí</h4><div class="lista">' + r.oficinas.features.map(o => tarjeta(o.properties)).join('') + '</div>'
    : '<p class="ayuda">Aquí no hay oficinas del Vicerrectorado.</p>';
  if (r.puntos.features.length) html += `<h3>También aquí</h3><ul>${r.puntos.features.map(x => `<li>${esc(nombrePunto(x.properties))}</li>`).join('')}</ul>`;
  if (r.edificios.length) html += `<h3>Edificios dentro (${r.edificios.length})</h3><ul>${r.edificios.map(e => `<li>${esc(e.nombre)} · ${m2(e.area_m2)}</li>`).join('')}</ul>`;
  html += `<details class="tec"><summary>Consulta SIG</summary>Contenido del polígono con <code>ST_DWithin</code> (tolerancia de borde) / <code>ST_Intersects</code>; superficie con <code>ST_Area</code> sobre <code>geography</code>.</details>`;
  mostrar(html);
  resaltado.clearLayers();
  L.geoJSON(f, { style: { color: '#e74c3c', weight: 3, fill: false } }).addTo(resaltado);
}

function miUbicacion() {
  return new Promise(ok => {
    const centro = () => ok({ ...mapa.getCenter(), aprox: true });
    if (!navigator.geolocation) return centro();
    navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), centro, { enableHighAccuracy: true, timeout: 6000 });
  });
}

async function buscar(t) {
  $('texto').value = t; $('limpiar').hidden = !t;
  const r = await api('/api/oficinas' + (t ? '?texto=' + encodeURIComponent(t) : ''));
  listaOficinas(r.features, t ? `Resultados para "${t}"` : 'Todas las oficinas');
}
$('buscar').onsubmit = e => { e.preventDefault(); buscar($('texto').value.trim()); };
document.querySelectorAll('.acceso[data-q]').forEach(b => b.onclick = () => buscar(b.dataset.q));

$('btn-cercana').onclick = async () => {
  const u = await miUbicacion();
  const r = await api(`/api/cercana?lat=${u.lat}&lon=${u.lng}&n=3`);
  const f = r.features[0];
  listaOficinas(r.features, `Las más cercanas ${u.aprox ? 'al centro del mapa' : 'a ti'}`,
    f ? `<p class="ayuda">La más cercana es <b>${esc(f.properties.nombre)}</b>, a ${mts(f.properties.distancia_m)}${aPie(f.properties.distancia_m)} (en línea recta).</p>` : '');
  L.marker(u).addTo(resaltado).bindTooltip(u.aprox ? 'Centro del mapa' : 'Estás aquí').openTooltip();
  if (f) L.polyline([[u.lat, u.lng], ll(f)], { color: '#1d4f91', dashArray: '6 4' }).addTo(resaltado);
};
document.querySelectorAll('#radios .pastilla').forEach(b => b.onclick = async () => {
  const u = await miUbicacion(), m = +b.dataset.m;
  const r = await api(`/api/radio?lat=${u.lat}&lon=${u.lng}&metros=${m}`);
  const cuenta = {};
  r.puntos.features.forEach(x => { const k = x.properties.subtipo || x.properties.tipo; cuenta[k] = (cuenta[k] || 0) + 1; });
  const NOMBRE = { porton: 'Portón', puerta: 'Puerta', entrada: 'Entrada', extintor: 'Extintor' }, bonito = k => NOMBRE[k] || k.charAt(0).toUpperCase() + k.slice(1);
  const otros = Object.keys(cuenta).length ? `<div class="seccion-f"><h3>También cerca</h3><ul class="otros-cerca">${Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${esc(bonito(k))}</span><b>${v}</b></li>`).join('')}</ul></div>` : '';
  listaOficinas(r.oficinas.features, `A menos de ${mts(m)} ${u.aprox ? 'del centro del mapa' : 'de ti'}`, otros);
  L.circle([u.lat, u.lng], { radius: m, color: '#1d4f91', weight: 2, fillOpacity: .05 }).addTo(resaltado);
  verEnMapa(L.latLng(u.lat, u.lng).toBounds(m * 2.2));
});
$('btn-dist').onclick = async () => {
  const a = $('dist-a').value, b = $('dist-b').value;
  if (!a || !b || a === b) return mostrar('<div class="respuesta">Elige dos oficinas distintas.</div>');
  const r = await api(`/api/distancia?a=${a}&b=${b}`);
  mostrar(`<div class="respuesta">De <b>${esc(r.desde)}</b> a <b>${esc(r.hasta)}</b> hay <b>${mts(r.metros)}</b> en línea recta${aPie(r.metros)}.</div>`);
  resaltado.clearLayers();
  const linea = L.geoJSON(r.linea, { style: { color: '#960018', weight: 3.5, dashArray: '2 7', lineCap: 'round', className: 'brillo' } }).addTo(resaltado);
  verEnMapa(linea.getBounds().pad(.3));
};
async function filtrar() {
  const dep = $('filtro-dep').value, clas = $('filtro-clas').value, p = new URLSearchParams();
  if (dep) p.set('dependencia', dep); if (clas) p.set('clasificacion', clas);
  const r = await api('/api/oficinas?' + p);
  (MISMO_PUNTO = {}, capas.oficinas.clearLayers()).addData(r);
  listaOficinas(r.features, [dep && $('filtro-dep').selectedOptions[0].text, clas && $('filtro-clas').selectedOptions[0].text].filter(Boolean).join(' · ') || 'Todas las oficinas');
}
$('filtro-dep').onchange = filtrar;
$('filtro-clas').onchange = filtrar;

// ---------------------------------------------------------------- directorio
function pintarDirectorio(deps) {
  // Un grupo de una sola oficina repetiría su nombre como título: esas van juntas, sin título
  const sueltas = [], grupos = [];
  deps.filter(d => d.nivel <= 1).forEach(d => {
    const hijos = new Set([d.id, ...deps.filter(x => x.padre_id === d.id && x.nivel === 2).map(x => x.id)]);
    const ofs = OFICINAS.filter(f => hijos.has(f.properties.dependencia_id));
    if (ofs.length === 1) sueltas.push(ofs[0]);
    else if (ofs.length) grupos.push(`<div class="grupo-dir"><h4>${esc(d.nombre)}</h4><div class="lista">${ofs.map(f => tarjeta(f.properties)).join('')}</div></div>`);
  });
  const html = grupos.join('') + (sueltas.length ? `<div class="grupo-dir"><h4>Otras oficinas</h4><div class="lista">${sueltas.map(f => tarjeta(f.properties)).join('')}</div></div>` : '');
  $('cuenta').textContent = OFICINAS.length;
  $('directorio').innerHTML = html;
  $('directorio').querySelectorAll('[data-oficina]').forEach(el => el.onclick = () => verOficina(+el.dataset.oficina));
}

// (la hoja inferior arrastrable está en ui.js)
$('texto').addEventListener('input', () => { $('limpiar').hidden = !$('texto').value; sugerir(); });
$('limpiar').onclick = () => { $('texto').value = ''; $('limpiar').hidden = true; inicio(); $('texto').focus(); };
document.querySelectorAll('.pastilla').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.pastilla').forEach(x => x.classList.toggle('activa', x === b));
}));

// ---------------------------------------------------------------- pestañas
function mostrarTab(t) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('activo', b.dataset.tab === t));
  document.querySelectorAll('.contenido').forEach(s => s.hidden = s.id !== 'tab-' + t);
  modoEdicion = t === 'equipo' && !!TOKEN && !$('editor').hidden;
  if (t === 'datos') cargarTabla();
}
document.querySelectorAll('.tab').forEach(b => b.onclick = () => { if (b.dataset.tab === 'inicio') inicio(); mostrarTab(b.dataset.tab); });
$('link-equipo').onclick = e => { e.preventDefault(); mostrarTab('equipo'); };

// ---------------------------------------------------------------- tabla de infraestructura
async function cargarTabla() {
  const [inf, of] = await Promise.all([api('/api/infraestructura'), api('/api/oficinas')]);
  const verif = of.features.filter(f => f.properties.verificacion === 'campo').length;
  const tot = k => inf.resumen.filter(r => r.capa === k).reduce((a, r) => a + (r.total || 0), 0);
  $('kpis').innerHTML = `<div class="kpi" data-accion="directorio"><b>${inf.cobertura.ubicadas}/${inf.cobertura.unidades}</b><span>unidades ubicadas</span></div>
    <div class="kpi" data-accion="todas"><b>${of.features.length}</b><span>oficinas en el mapa</span></div>
    <div class="kpi" data-accion="capa:vias"><b>${((tot('Senderos') + tot('Vías internas')) / 1000).toFixed(1).replace('.', ',')} km</b><span>de caminos</span></div>`;
  $('resumen').innerHTML = `
    <table><tr><th>Tipo</th><th>Capa</th><th>Cant.</th><th>Total</th></tr>${inf.resumen.map(r =>
      `<tr${CAPA_DE[r.capa] && r.cantidad ? ` class="fila-clic" data-accion="capa:${CAPA_DE[r.capa]}" title="Ver en el mapa"` : ''}><td>${r.geometria}</td><td>${esc(r.capa)}</td><td class="num">${r.cantidad}</td><td class="num">${r.total == null ? '—' : Math.round(r.total).toLocaleString('es-BO') + ' ' + r.unidad}</td></tr>`).join('')}</table>`;
  $('tabla-oficinas').innerHTML = `<table><tr><th>Oficina</th><th>Edificio</th><th>Superficie del edificio</th><th>Depende de</th><th>Código</th><th>Lat, Lon</th></tr>${of.features.map(({ properties: p }) =>
    `<tr data-oficina="${p.id}" class="fila-clic"><td>${esc(p.nombre)}</td><td>${esc(p.edificio || '—')}</td><td class="num">${p.edificio_area_m2 ? m2(p.edificio_area_m2) : '—'}</td><td>${esc(p.dependencia)}</td><td>${p.codigo}</td><td class="num">${p.lat}, ${p.lon}</td></tr>`).join('')}</table>`;
  $('tabla-oficinas').querySelectorAll('[data-oficina]').forEach(el => el.onclick = () => verOficina(+el.dataset.oficina));
}
$('btn-imprimir').onclick = () => {
  $('fecha-plano').textContent = new Date().toLocaleDateString('es-BO');
  mapa.fitBounds(capas.zonas.getBounds().isValid() ? capas.zonas.getBounds() : capas.edificios.getBounds());
  setTimeout(() => { mapa.invalidateSize(); window.print(); }, 800);
};

// ---------------------------------------------------------------- equipo: digitalización y edición
let modoEdicion = false, modoDig = false, DEPS = [], CLAS = [];
async function entrar(t, silencioso) {
  TOKEN = t;
  try { await api('/api/admin/check'); } catch (e) { TOKEN = ''; try { sessionStorage.removeItem('token'); } catch (_) {} if (!silencioso) toast('Token incorrecto'); return; }
  try { sessionStorage.setItem('token', t); } catch (_) {}
  $('login').hidden = true; $('editor').hidden = false; modoEdicion = !$('tab-equipo').hidden;
}
$('btn-login').onclick = () => entrar($('token').value.trim());
$('btn-salir').onclick = () => {
  TOKEN = ''; try { sessionStorage.removeItem('token'); } catch (_) {}
  $('login').hidden = false; $('editor').hidden = true; $('edit-form').hidden = true; modoEdicion = false; mostrarTab('inicio');
};
const opciones = (arr, val, txt, sel) => arr.map(x => `<option value="${x[val]}" ${x[val] == sel ? 'selected' : ''}>${esc(txt(x))}</option>`).join('');

async function editarOficina(id) {
  const { properties: p } = await api(`/api/oficinas/${id}`);
  const campo = (k, label, tipo = 'text') => `<label>${label}<${tipo === 'area' ? 'textarea rows="2"' : `input type="${tipo}"`} name="${k}" ${tipo === 'area' ? '' : `value="${esc(p[k])}"`} style="width:100%">${tipo === 'area' ? esc(p[k]) + '</textarea>' : ''}</label>`;
  const f = $('edit-form');
  f.hidden = false;
  f.innerHTML = `<b>${esc(p.codigo)} · ${esc(p.nombre)}</b>
    ${campo('nombre', 'Nombre').replace('<input', '<input required')}${campo('sigla', 'Sigla')}
    <label>Clasificación<select name="clasificacion" style="width:100%">${opciones(CLAS, 'codigo', x => x.nombre, p.clasificacion)}</select></label>
    <label>Dependencia<select name="dependencia_id" style="width:100%">${opciones(DEPS, 'id', x => x.nombre, p.dependencia_id)}</select></label>
    ${campo('funcion', 'Función', 'area')}${campo('tramites', 'Trámites (separados por ;)', 'area')}
    ${campo('responsable', 'Responsable')}${campo('cargo_responsable', 'Cargo')}${campo('piso', 'Piso')}
    ${campo('horario', 'Horario')}${campo('telefono', 'Teléfono')}${campo('email', 'Correo', 'email')}
    <label class="check"><input type="checkbox" name="verificado" ${p.verificado ? 'checked' : ''}> Ubicación verificada${p.verificacion === 'campo' ? ' en campo (GPS)' : p.verificacion === 'grupo' ? ' por el grupo' : ''}</label>
    <div class="fila"><button class="primario">Guardar</button><button type="button" id="btn-mover" class="secundario">Mover en el mapa</button></div>`;
  f.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    d.verificado = f.verificado.checked; d.dependencia_id = +d.dependencia_id;
    Object.keys(d).forEach(k => { if (d[k] === '') d[k] = null; });
    await api(`/api/oficinas/${id}`, { method: 'PATCH', body: JSON.stringify(d) });
    await recargar(); toast('Cambios guardados');
  };
  $('btn-mover').onclick = () => esperarClic(async ll => {
    await api(`/api/oficinas/${id}/ubicacion?lat=${ll.lat}&lon=${ll.lng}`, { method: 'PATCH' });
    await recargar();
  });
  marcar([[p.lat, p.lon]]);
}

function esperarClic(cb) {
  modoDig = true; document.body.classList.add('modo-dig');
  mapa.once('click', e => { modoDig = false; document.body.classList.remove('modo-dig'); cb(e.latlng); });
}
$('btn-digitalizar').onclick = () => {
  const tipo = $('dig-tipo').value;
  $('dig-form').innerHTML = '<p class="nota">Toca el mapa donde está el elemento…</p>';
  esperarClic(ll => {
    const esOf = tipo === 'oficina';
    $('dig-form').innerHTML = `<p class="nota">Coordenada: ${ll.lat.toFixed(7)}, ${ll.lng.toFixed(7)}</p>
      <label>Nombre<input id="dig-nombre" style="width:100%" ${esOf ? 'required' : ''}></label>
      ${esOf ? `<label>Dependencia<select id="dig-dep" style="width:100%">${opciones(DEPS, 'id', x => x.nombre)}</select></label>
        <label>Clasificación<select id="dig-clas" style="width:100%">${opciones(CLAS.filter(c => ['DESPACHO', 'DIRECCION', 'ATENCION'].includes(c.codigo)), 'codigo', x => x.nombre, 'ATENCION')}</select></label>`
        : `<label>Detalle<input id="dig-sub" style="width:100%" placeholder="${tipo === 'servicio' ? 'Baños, comedor, consultorio…' : tipo === 'entrada' ? 'puerta / portón' : 'PQS 6 kg'}"></label>`}
      <button id="dig-guardar" type="button" class="primario">Guardar</button>`;
    const tmp = L.circleMarker(ll, { radius: 9, color: '#e74c3c' }).addTo(resaltado);
    $('dig-guardar').onclick = async () => {
      const nombre = $('dig-nombre').value.trim() || null;
      if (esOf) await api('/api/oficinas', { method: 'POST', body: JSON.stringify({ nombre, dependencia_id: +$('dig-dep').value, clasificacion: $('dig-clas').value, lat: ll.lat, lon: ll.lng }) });
      else await api('/api/puntos', { method: 'POST', body: JSON.stringify({ tipo, subtipo: $('dig-sub').value || null, nombre: nombre || (tipo === 'extintor' ? 'Extintor' : null), lat: ll.lat, lon: ll.lng }) });
      tmp.remove(); $('dig-form').innerHTML = ''; toast('Punto guardado');
      await recargar();
    };
  });
};

// ---------------------------------------------------------------- edificios en 3D (extrusión 2.5D)
// Se levanta el polígono real del edificio: paredes y techo desplazado hacia arriba según la altura en metros
// ¿El punto [x,y] está dentro del anillo o a menos de `m` metros de su borde? (aprox. plana, suficiente a escala de campus)
function cercaDe([x, y], anillo, m) {
  const kx = 111320 * Math.cos(y * Math.PI / 180), ky = 110540;
  let dentro = false, dmin = Infinity;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dentro = !dentro;
    const ax = (xi - x) * kx, ay = (yi - y) * ky, bx = (xj - x) * kx, by = (yj - y) * ky, dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    dmin = Math.min(dmin, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return dentro || dmin <= m;
}
// Edificios donde hay oficinas del Vicerrectorado (punto dentro o a ≤ 6 m); altura = pisos × 3,5 m (6 m si no se conoce el número de pisos)
const alto3D = p => p.nro_pisos ? p.nro_pisos * 3.5 : 6;
let EDIF_3D = [];
mapa.createPane('edif3d').style.zIndex = 396;
const capa3D = L.layerGroup().addTo(mapa);
// Técnica de OSM Buildings clásico (github.com/kekscom/osmbuildings, BSD-2): cámara en perspectiva al pie
// de la pantalla, techo = base alejada de la cámara según la altura, solo paredes visibles (backface culling),
// dos tonos de pared según su orientación y edificios ordenados de lejos a cerca.
const CAM_Z = 450, C3D_CLARO = { techo: '#f1e4e4', borde: '#c79a9a', pared: '#d6bcbc', paredAlt: '#e3cfcf' },
  C3D_OSCURO = { techo: '#4a2530', borde: '#b0505f', pared: '#2a141b', paredAlt: '#361a22' };
let C3D = document.documentElement.classList.contains('oscuro') ? C3D_OSCURO : C3D_CLARO;   // claros y sutiles, como Apple/Google Maps
function dibujar3D() {
  capa3D.clearLayers();
  if (mapa.getZoom() < 16) return;
  const tam = mapa.getSize(), cam = L.point(tam.x / 2, tam.y + 400);   // cámara por debajo de la pantalla: se ven las fachadas
  const pxPorM = mapa.latLngToContainerPoint(mapa.getCenter()).distanceTo(mapa.latLngToContainerPoint(
    L.latLng(mapa.getCenter().lat + 1 / 110540, mapa.getCenter().lng)));
  const aLatLng = pt => mapa.containerPointToLatLng(pt);
  EDIF_3D.map(f => {
    const base = f.geometry.coordinates[0].map(([x, y]) => mapa.latLngToContainerPoint(L.latLng(y, x)));
    const c = base.slice(0, -1).reduce((a, p) => a.add(p), L.point(0, 0)).divideBy(base.length - 1);
    return { f, base, d: c.distanceTo(cam) };
  }).sort((a, b) => b.d - a.d).forEach(({ f, base }) => {
    const h = Math.min(alto3D(f.properties) * pxPorM, CAM_Z - 50), k = CAM_Z / (CAM_Z - h);
    const techo = base.map(p => cam.add(p.subtract(cam).multiplyBy(k)));
    // orden horario en pantalla para que el test de visibilidad funcione con cualquier sentido de digitalización
    let area = 0; for (let i = 0; i < base.length - 1; i++) area += base[i].x * base[i + 1].y - base[i + 1].x * base[i].y;
    const s = area > 0 ? 1 : -1;
    for (let i = 0; i < base.length - 1; i++) {
      const a = base[i], b = base[i + 1], ta = techo[i];
      if (s * ((b.x - a.x) * (ta.y - a.y) - (ta.x - a.x) * (b.y - a.y)) <= 0) continue;   // pared de espaldas
      const color = (a.x < b.x) === (a.y < b.y) ? C3D.paredAlt : C3D.pared;
      L.polygon([a, b, techo[i + 1], ta].map(aLatLng), { pane: 'edif3d', stroke: true, color, weight: .6,
        fillColor: color, fillOpacity: 1, interactive: false }).addTo(capa3D);
    }
    L.polygon(techo.map(aLatLng), { pane: 'edif3d', color: C3D.borde, weight: 1, opacity: .9, fillColor: C3D.techo, fillOpacity: 1 })
      .on('click', () => verContenido('edificio', f)).addTo(capa3D);
  });
}
let pend3D = 0;
mapa.on('zoomend moveend resize', dibujar3D).on('move', () => { cancelAnimationFrame(pend3D); pend3D = requestAnimationFrame(dibujar3D); });


// ---------------------------------------------------------------- puntos dentro de una oficina
// Ventanillas, información, puertas… de una oficina son parte de ella: no se dibujan como marcadores sueltos
// (se tapaban entre sí); se listan en la ficha de la oficina. Pertenecen a la oficina los puntos a menos de 12 m
// y los del levantamiento de campo pegados (≤ 2,5 m) a su edificio, p. ej. las ventanillas del fondo de la galería.
const DENTRO_M = 12, PEGADO_M = 2.5;
let EDIFICIOS = [];
const puntosDe = of => {
  const edifs = EDIFICIOS.filter(e => cercaDe(of.geometry.coordinates, e.geometry.coordinates[0], 6));
  return PUNTOS.filter(x => L.latLng(ll(x)).distanceTo(ll(of)) <= DENTRO_M ||
    (/^Campo/.test(x.properties.fuente) && edifs.some(e => cercaDe(x.geometry.coordinates, e.geometry.coordinates[0], PEGADO_M))));
};
// Plano esquemático de lo que hay dentro (como los mapas de interiores: puestos numerados y tocables)
function planoDentro(ps, indicaciones = '') {
  const num = x => +(x.properties.nombre.match(/\d+/)?.[0] || 0);
  const vent = ps.filter(x => x.properties.subtipo === 'Ventanilla').sort((a, b) => num(a) - num(b));
  const nota = {};   // "El certificado de no deudor se atiende en la ventanilla 2" → { 2: 'Certificado de no deudor' }
  (indicaciones || '').split(/\.\s*/).forEach(o => { const m = o.match(/^(?:El |La )?(.+?) se atiende en la ventanilla (\d+)/i); if (m) nota[+m[2]] = m[1][0].toUpperCase() + m[1].slice(1); });
  const otros = ps.filter(x => x.properties.subtipo !== 'Ventanilla');
  const nombre = x => { const n = (x.properties.nombre || x.properties.subtipo || x.properties.tipo).split(' · ')[0]; return /^Departamento/.test(n) ? 'Puerta principal' : n; };
  return `<div class="plano" aria-label="Plano de la oficina">
    ${vent.length ? `<div class="pasillo">${vent.map(x => `<button type="button" class="vent${nota[num(x)] ? ' con-nota' : ''}" data-accion="interior:${x.properties.id}" title="${esc(nota[num(x)] || 'Ventanilla ' + num(x))}"><b>${String(num(x)).padStart(2, '0')}</b>${nota[num(x)] ? '<i></i>' : ''}</button>`).join('')}</div>
    <p class="leyenda-plano">Ventanillas · toca una para verla en el mapa${Object.keys(nota).length ? ' · <i></i> atención especial' : ''}</p>` : ''}
    ${Object.entries(nota).map(([n, t]) => `<p class="nota-vent"><b>${String(n).padStart(2, '0')}</b> ${esc(t)}</p>`).join('')}
    ${otros.length ? `<div class="hitos">${otros.map(x => `<button type="button" class="hito" data-accion="interior:${x.properties.id}"><span style="color:${colorIcono(x.properties)}">${glifo(iconoDe(x.properties), 13)}</span>${esc(nombre(x))}</button>`).join('')}</div>` : ''}
  </div>`;
}
// Muestra un punto del interior en el mapa, bien de cerca y con su nombre
function verInterior(id) {
  const f = PUNTOS.find(x => x.properties.id === id); if (!f) return;
  resaltado.eachLayer(l => l.options.interior && resaltado.removeLayer(l));
  const n = (f.properties.nombre || '').split(' · ')[0];
  document.querySelectorAll('.vent.activa,.hito.activa').forEach(b => b.classList.remove('activa'));
  document.querySelector(`[data-accion="interior:${id}"]`)?.classList.add('activa');
  L.marker(ll(f), { interior: true, interactive: false, icon: L.divIcon({ className: '', iconSize: [0, 0],
    html: `<div class="marca-interior"><i></i><span>${esc(n)}</span></div>` }) }).addTo(resaltado);
  // Centrar el punto en la parte del mapa que queda visible sobre la hoja
  let centro = L.latLng(ll(f));
  if (MOVIL()) {
    altoHoja(PARADAS()[1]);
    const visible = innerHeight - PARADAS()[1], arriba = 70;
    centro = mapa.unproject(mapa.project(centro, 20).add([0, innerHeight / 2 - (arriba + (visible - arriba) / 2)]), 20);
  }
  mapa.flyTo(centro, 20, { duration: SIN_MOV ? 0 : .5 });
}

// ---------------------------------------------------------------- carga inicial
async function recargar() {
  const [z, e, v, p, o] = await Promise.all(['zonas', 'edificios', 'vias', 'puntos', 'oficinas'].map(c => api('/api/' + c)));
  capas.zonas.clearLayers().addData(z); capas.edificios.clearLayers().addData(e); capas.vias.clearLayers().addData(v);
  PUNTOS = p.features; EDIFICIOS = e.features; const interior = new Set(o.features.flatMap(puntosDe));
  capas.puntos.clearLayers().addData(p.features.filter(x => !interior.has(x))); (MISMO_PUNTO = {}, capas.oficinas.clearLayers()).addData(o);
  EDIF_3D = e.features.filter(f => o.features.some(of => cercaDe(of.geometry.coordinates, f.geometry.coordinates[0], 6))); dibujar3D();
  OFICINAS = o.features; PUNTOS = p.features;
  const opts = '<option value="">Elige una oficina…</option>' + o.features.map(f => `<option value="${f.properties.id}">${esc(f.properties.nombre)}</option>`).join('');
  $('dist-a').innerHTML = opts; $('dist-b').innerHTML = opts;
  if (DEPS.length) pintarDirectorio(DEPS);
  return { z, e, o };
}
(async () => {
  const [, deps, clas] = await Promise.all([recargar(), api('/api/dependencias'), api('/api/clasificaciones')]);
  DEPS = deps; CLAS = clas;
  pintarDirectorio(deps);
  window.DATOS_LISTOS = { deps };
  document.dispatchEvent(new CustomEvent('datos-listos', { detail: { deps } }));
  deps.forEach(d => $('filtro-dep').add(new Option('  '.repeat(d.nivel) + d.nombre, d.id)));
  clas.filter(c => ['DESPACHO', 'DIRECCION', 'ATENCION'].includes(c.codigo)).forEach(c => $('filtro-clas').add(new Option(c.nombre, c.codigo)));
  mapa.invalidateSize();
  etiquetasSegunZoom(); requestAnimationFrame(despejar);
  const campus = capas.zonas.getLayers().filter(l => l.feature.properties.tipo === 'campus');
  const mg = margenes();
  const marco = campus.length ? L.featureGroup(campus).getBounds() : capas.edificios.getBounds();
  OFICINAS.forEach(f => { const p = L.latLng(ll(f)); if (marco.pad(.5).contains(p)) marco.extend(p); });
  const params = new URLSearchParams(location.search);
  // con ?oficina= no encuadrar el campus: esa animación podía terminar después y sacar el mapa de la oficina
  if (!params.get('oficina')) mapa.fitBounds(marco, { paddingTopLeft: mg.tl, paddingBottomRight: mg.br });
  if (params.get('oficina')) verOficina(+params.get('oficina'));
  if (params.has('equipo')) mostrarTab('equipo');
  if (TOKEN) entrar(TOKEN, true);
})();


// ---------------------------------------------------------------- ruta a pie dentro del campus (como Google Maps)
// Grafo con los senderos y vías del mapa; camino más corto (Dijkstra) desde tu ubicación hasta la oficina.
let GRAFO = null, capaRuta = null;
mapa.createPane('ruta').style.zIndex = 640;
const DESDE_PRUEBA = new URLSearchParams(location.search).get('desde');   // para pruebas: ?desde=lat,lon
function armarGrafo() {
  const nodos = new Map(), ady = [], pos = [];
  const id = c => { const k = c[0].toFixed(6) + ',' + c[1].toFixed(6); if (!nodos.has(k)) { nodos.set(k, pos.length); pos.push(L.latLng(c[1], c[0])); ady.push([]); } return nodos.get(k); };
  const tramos = [];
  capas.vias.eachLayer(l => {
    const g = l.feature.geometry, lineas = g.type === 'MultiLineString' ? g.coordinates : [g.coordinates];
    lineas.forEach(cs => { for (let i = 1; i < cs.length; i++) {
      const a = id(cs[i - 1]), b = id(cs[i]), d = pos[a].distanceTo(pos[b]);
      ady[a].push([b, d]); ady[b].push([a, d]); tramos.push([a, b]);
    } });
  });
  // Los caminos de OpenStreetMap a veces terminan a pocos metros de otro sin tocarlo: se unen los extremos sueltos
  const crs = mapa.options.crs, P = pos.map(p => crs.project(p)), base = tramos.slice();
  pos.forEach((_, i) => {
    if (ady[i].length !== 1) return;
    let mejor = null;
    for (const [a, b] of base) {
      if (a === i || b === i || a === ady[i][0][0] && b === i) continue;
      const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y;
      const t = Math.max(0, Math.min(1, ((P[i].x - A.x) * dx + (P[i].y - A.y) * dy) / (dx * dx + dy * dy || 1)));
      const q = crs.unproject(L.point(A.x + t * dx, A.y + t * dy)), d = pos[i].distanceTo(q);
      if (d > 0.05 && (!mejor || d < mejor.d)) mejor = { d, a, b, q };
    }
    if (!mejor || mejor.d > 8) return;
    const k = pos.length; pos.push(mejor.q); P.push(crs.project(mejor.q)); ady.push([]);
    [mejor.a, mejor.b, i].forEach(j => { const d = mejor.q.distanceTo(pos[j]); ady[k].push([j, d]); ady[j].push([k, d]); tramos.push([k, j]); });
  });
  // Grupos de caminos sin unión en el mapa (plazas o patios abiertos): se cruzan a pie por el punto más cercano
  const grupo = new Int32Array(pos.length).fill(-1); let ng = 0;
  for (let i = 0; i < pos.length; i++) { if (grupo[i] >= 0) continue; const pila = [i]; grupo[i] = ng;
    while (pila.length) { const u = pila.pop(); for (const [v] of ady[u]) if (grupo[v] < 0) { grupo[v] = ng; pila.push(v); } } ng++; }
  for (let x = 0; x < ng; x++) for (let y = x + 1; y < ng; y++) {
    let m = null;
    for (let i = 0; i < pos.length; i++) if (grupo[i] === x) for (let j = 0; j < pos.length; j++) if (grupo[j] === y) {
      const d = pos[i].distanceTo(pos[j]); if (!m || d < m.d) m = { d, i, j }; }
    if (m && m.d < 80) { ady[m.i].push([m.j, m.d * 1.2]); ady[m.j].push([m.i, m.d * 1.2]); tramos.push([m.i, m.j]); }
  }
  return { pos, ady, tramos };
}
// Punto más cercano sobre algún tramo: se agrega como nodo temporal unido a sus dos extremos
function engancharEn(G, latlng) {
  const P = mapa.options.crs.project(latlng); let mejor = null;
  for (const [a, b] of G.tramos) {
    const A = mapa.options.crs.project(G.pos[a]), B = mapa.options.crs.project(G.pos[b]);
    const dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.y - A.y) * dy) / (dx * dx + dy * dy || 1)));
    const Q = L.point(A.x + t * dx, A.y + t * dy), d = P.distanceTo(Q);
    if (!mejor || d < mejor.d) mejor = { d, a, b, q: mapa.options.crs.unproject(Q) };
  }
  return mejor;
}
function caminoMasCorto(G, desde, hasta) {
  const n = G.pos.length, ady = G.ady.map(x => x.slice()), pos = G.pos.slice();
  const nuevo = e => { const i = pos.length; pos.push(e.q); ady.push([]);
    [e.a, e.b].forEach(k => { const d = e.q.distanceTo(pos[k]); ady[i].push([k, d]); ady[k].push([i, d]); }); return i; };
  const s = nuevo(desde), t = nuevo(hasta);
  if (desde.a === hasta.a && desde.b === hasta.b) { const d = desde.q.distanceTo(hasta.q); ady[s].push([t, d]); ady[t].push([s, d]); }
  const dist = new Float64Array(pos.length).fill(Infinity), prev = new Int32Array(pos.length).fill(-1), heap = [[0, s]]; dist[s] = 0;
  const sube = () => { let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const saca = () => { const top = heap[0], ult = heap.pop(); if (heap.length) { heap[0] = ult; let i = 0;
    for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) { const [d, u] = saca(); if (u === t) break; if (d > dist[u]) continue;
    for (const [v, w] of ady[u]) if (d + w < dist[v]) { dist[v] = d + w; prev[v] = u; heap.push([dist[v], v]); sube(); } }
  if (!isFinite(dist[t])) return null;
  const camino = []; for (let u = t; u !== -1; u = prev[u]) camino.unshift(pos[u]);
  return { camino, metros: dist[t] };
}
function ubicacionRuta() {
  const q = DESDE_PRUEBA;
  if (q) { const [a, b] = q.split(',').map(Number); return Promise.resolve(L.latLng(a, b)); }
  return new Promise((ok, mal) => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(p => ok(L.latLng(p.coords.latitude, p.coords.longitude)), mal, { enableHighAccuracy: true, timeout: 10000 })
    : mal());
}
function quitarRuta() { if ($('mapa').classList.contains('con-ruta') && MOVIL() && typeof altoHoja === 'function') altoHoja(PARADAS()[1]); $('mapa').classList.remove('con-ruta'); if (capaRuta) { capaRuta.remove(); capaRuta = null; } document.querySelector('.tarjeta-ruta')?.remove(); }
async function trazarRuta(destino, nombre, gmaps) {
  const btn = $('btn-ruta'); btn?.classList.add('buscando');
  let origen, sinUbic = false;
  // Sin permiso de ubicación (o en interiores): la ruta sale de la entrada de la Av. Busch, así «Cómo llegar» siempre funciona
  try { origen = await ubicacionRuta(); } catch (_) { origen = L.latLng(-17.77312, -63.19713); sinUbic = true; toast('Sin tu ubicación: te muestro la ruta desde la entrada de la Av. Busch'); }
  btn?.classList.remove('buscando');
  GRAFO ||= armarGrafo();
  const eo = engancharEn(GRAFO, origen), ed = engancharEn(GRAFO, L.latLng(destino));
  const r = eo && ed && caminoMasCorto(GRAFO, eo, ed);
  quitarRuta();
  const lejos = origen.distanceTo(eo?.q || origen) > 150;
  let linea = r ? [origen, ...r.camino, L.latLng(destino)] : [origen, L.latLng(destino)];
  let metros = r ? origen.distanceTo(r.camino[0]) + r.metros + r.camino.at(-1).distanceTo(destino) : origen.distanceTo(destino);
  // Fuera del campus: tramo por las calles reales (OSRM a pie) hasta la entrada más cercana, y luego los senderos del campus
  let calles = false;
  if (lejos && r) try {
    const a = r.camino[0], u = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${origen.lng},${origen.lat};${a.lng},${a.lat}?overview=full&geometries=geojson`;
    const j = await (await fetch(u)).json(), ruta = j.routes?.[0];
    if (ruta) { linea = [...ruta.geometry.coordinates.map(([x, y]) => L.latLng(y, x)), ...r.camino, L.latLng(destino)]; metros = ruta.distance + r.metros + r.camino.at(-1).distanceTo(destino); calles = true; }
  } catch (_) {}
  const osc = document.documentElement.classList.contains('oscuro');
  const [borde, tinta] = osc ? ['#2a0d0d', '#f87171'] : ['#fff', '#880000'];
  capaRuta = L.layerGroup([
    L.polyline(linea, { color: borde, weight: 10, opacity: .95, interactive: false, lineCap: 'round', lineJoin: 'round' }),
    L.polyline(linea, { color: tinta, weight: 6, interactive: false, lineCap: 'round', lineJoin: 'round' }),
    L.marker(origen, { icon: L.divIcon({ className: '', iconSize: [18, 18], html: '<div class="yo"></div>' }), interactive: false, title: 'Estás aquí', pane: 'ruta' }),
    L.marker(destino, { icon: L.divIcon({ className: '', iconSize: [20, 20], html: `<div class="fin-ruta" style="--c:${tinta}"></div>` }), interactive: false, title: nombre, pane: 'ruta' }),
  ]).addTo(mapa);
  $('mapa').classList.add('con-ruta');
  const min = Math.max(1, Math.round(metros / 75));
  const t = document.createElement('div'); t.className = 'tarjeta-ruta'; t.setAttribute('role', 'status');
  t.innerHTML = `<div><b>${min} min</b> a pie · ${metros < 1000 ? Math.round(metros) + ' m' : (metros / 1000).toFixed(1).replace('.', ',') + ' km'}<small>${sinUbic ? 'Desde la entrada de la Av. Busch hasta ' + esc(nombre) : lejos && !calles ? 'Sin internet: fuera del campus va en línea recta' : 'Hasta ' + esc(nombre)}</small></div>
    <a href="${gmaps}" target="_blank" rel="noopener">Google Maps</a><button type="button" aria-label="Quitar la ruta">✕</button>`;
  t.querySelector('button').onclick = quitarRuta;
  $('mapa').appendChild(t); L.DomEvent.disableClickPropagation(t);
  // Encuadre con aire para la tarjeta de arriba y los botones de los costados
  // Como Google Maps: en el celular la hoja baja al mínimo (la guía sigue a la vista) y se ve la ruta COMPLETA, sin acercar de más
  if (MOVIL() && typeof altoHoja === 'function') altoHoja(PARADAS()[0]);
  setTimeout(() => { const g = document.querySelector('.guia:not([hidden])'), gw = !MOVIL() && g ? g.offsetWidth : 0;
    // en el celular la ruta se encuadra entre la tarjeta (arriba) y la guía o la hoja (abajo), para que nada la tape
    const abajo = MOVIL() ? Math.max(PARADAS()[0], g ? innerHeight - g.getBoundingClientRect().top : 0) : 0;
    const m = MOVIL() ? { tl: [28, t.getBoundingClientRect().bottom - mapa.getContainer().getBoundingClientRect().top + 70], br: [28, abajo + 20] } : margenes();
    mapa.fitBounds(L.latLngBounds(linea), { paddingTopLeft: [m.tl[0] + 24, m.tl[1]], paddingBottomRight: [m.br[0] + 24 + gw, m.br[1]], maxZoom: 17 }); }, MOVIL() ? 380 : 0);
  return true;
}
