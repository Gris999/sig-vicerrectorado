// Genera el informe en LaTeX reutilizando el contenido de generar.js
const fs = require('fs'), path = require('path');
const W = __dirname, PROY = '/Users/pedroalaca/Projects/sig-vicerrectorado';
const OUT = path.join(PROY, 'docs/informe/latex');
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
const UML = p => path.join(W, 'uml', p), CAP = p => path.join(PROY, 'docs/informe/capturas', p);
const ANCHO = 9026;
const AlignmentType = { JUSTIFIED: 'j', LEFT: 'l', CENTER: 'c' };

const esc = s => String(s).replace(/\\/g, '\\textbackslash{}').replace(/([&%$#_{}])/g, '\\$1')
  .replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}').replace(/<->/g, '<{}->');
const t = (text, o = {}) => { let s = /^https?:\/\/\S+$/.test(String(text).trim()) ? `\\url{${String(text).trim()}}` : esc(text); if (o.color) s = `\\textcolor[HTML]{${o.color}}{${s}}`; if (o.italics) s = `\\textit{${s}}`; if (o.bold) s = `\\textbf{${s}}`; return s; };
const runs = x => Array.isArray(x) ? x.join('') : (typeof x === 'string' && !x.startsWith('\\') ? esc(x) : x);
function P(text, o = {}) {
  const s = Array.isArray(text) ? text.join('') : esc(text);
  if (!s) return '\\medskip\n';
  if (o.keepNext) return `%KEEP%${s}`;
  if (o.indent) return `{\\leftskip=1.2em ${s}\\par}\n\n`;
  return (o.align === 'c' ? `\\begin{center}${s}\\end{center}` : s) + '\n\n';
}
const B = (l, x) => P([t(l, { bold: true }), t(x)]);
const toc = (lvl, cmd, s) => (cmd === 'chapter' ? '' : '\\Needspace{7\\baselineskip}\n') + `\\${cmd}*{${esc(s)}}\n\\addcontentsline{toc}{${lvl}}{${esc(s)}}\n`;
const H1 = s => toc('chapter', 'chapter', s), H2 = s => toc('section', 'section', s), H3 = s => toc('subsection', 'subsection', s);
const salto = () => '\\clearpage\n';
const item = x => '  \\item ' + (Array.isArray(x) ? t(x[0], { bold: true }) + t(x[1]) : esc(x)) + '\n';
const vinetas = a => `\\begin{itemize}\n${a.map(item).join('')}\\end{itemize}\n`;
const numerada = a => `\\begin{enumerate}\n${a.map(item).join('')}\\end{enumerate}\n`;
let nimg = 0;
function copia(f) { const n = `img/${String(++nimg).padStart(2, '0')}${path.extname(f)}`; fs.copyFileSync(f, path.join(OUT, n)); return n; }
function imagen(f, px, cap) {
  const w = Math.min((px || 600) / 600, 1).toFixed(2);
  return [`\\begin{figure}[H]\\centering\\includegraphics[width=${w}\\linewidth,height=0.8\\textheight,keepaspectratio]{${copia(f)}}${cap ? `\\caption*{\\small\\itshape ${esc(cap)}}` : ''}\\end{figure}\n`];
}
const col = a => `>{\\raggedright\\arraybackslash}p{\\dimexpr ${(a / ANCHO).toFixed(3)}\\linewidth-2\\tabcolsep-0.6pt\\relax}`;
function tabla(cab, filas, anchos, o = {}) {
  const spec = '|' + anchos.map(col).join('|') + '|';
  const fill = o.fillCab || 'E8E8E8', fg = o.colorCab;
  const c = s => fg ? `\\textcolor[HTML]{${fg}}{\\textbf{${esc(s)}}}` : `\\textbf{${esc(s)}}`;
  let s = `\\begin{longtable}{${spec}}\\hline\n`;
  if (cab) s += `\\rowcolor[HTML]{${fill}} ` + cab.map(c).join(' & ') + ' \\\\ \\hline\\endhead\n';
  s += filas.map(f => f.map((x, i) => (o.centrar && o.centrar.includes(i) ? '\\centering\\arraybackslash ' : '') + (o.primeraNegrita && i === 0 ? `\\textbf{${cel(x)}}` : cel(x))).join(' & ') + ' \\\\ \\hline').join('\n');
  return s + '\n\\end{longtable}\n';
}
const cel = x => /^\S{1,12}$/.test(String(x)) ? `\\mbox{${esc(x)}}` : esc(x).replace(/([,\/_])(?=\S)/g, '$1\\allowbreak{}').replace(/([A-Za-z])\((?=\S)/g, '$1(\\allowbreak{}');
const titTabla = s => `\\noindent\\textbf{${esc(s)}}\\par\\nopagebreak\n`;
const codigo = x => [`\\begin{Verbatim}[fontsize=\\scriptsize,frame=single,breaklines=true,breakanywhere=true]\n${x.replace(/\t/g, '    ')}\n\\end{Verbatim}\n`];
function casoDeUso(c) {
  const l = a => `\\begin{minipage}[t]{\\linewidth}\\raggedright\\begin{enumerate}[nosep,leftmargin=*,topsep=0pt]\n${a.map(x => '\\item ' + esc(x)).join('\n')}\n\\end{enumerate}\\end{minipage}`;
  const e = a => `\\begin{minipage}[t]{\\linewidth}\\raggedright\\begin{itemize}[nosep,leftmargin=*,topsep=0pt]\n${a.map(x => '\\item ' + esc(x)).join('\n')}\n\\end{itemize}\\end{minipage}`;
  const fila = (k, v) => `\\textbf{${k}} & ${v} \\\\ \\hline\n`;
  return ['\\Needspace{0.42\\textheight}\n' + H3(`${c.id}: ${c.nombre}`),
    `\\begin{longtable}{|${col(2300)}|${col(ANCHO - 2300)}|}\\hline\n\\multicolumn{2}{|c|}{\\includegraphics[width=0.75\\linewidth,height=0.35\\textheight,keepaspectratio]{${copia(UML(c.id + '.png'))}}} \\\\ \\hline\n` +
    fila('Nombre', esc(`${c.id}: ${c.nombre}`)) + fila('Propósito', esc(c.proposito)) + fila('Descripción', esc(c.descripcion)) + fila('Actor', esc(c.actor)) +
    fila('PreCondición', esc(c.pre)) + fila('Flujo', l(c.flujo)) + fila('PostCondición', esc(c.post)) + fila('Excepciones', e(c.exc)) + '\\end{longtable}\n'];
}
function tablaImagenes(fs_, et) {
  return '\\begin{figure}[H]\\centering\n' + fs_.map((f, i) => `\\begin{minipage}[t]{0.31\\linewidth}\\centering\\includegraphics[width=\\linewidth]{${copia(f)}}\\\\[2pt]{\\small\\itshape ${esc(et[i])}}\\end{minipage}`).join('\\hfill\n') + '\n\\end{figure}\n';
}

// Reutiliza datos y cuerpo de generar.js
const src = fs.readFileSync(path.join(W, 'generar.js'), 'utf8');
const datos = src.slice(src.indexOf('// ---------- contenido'), src.indexOf('// ---------- documento'));
let cuerpo = src.slice(src.indexOf('// Introducción'), src.indexOf('const doc = new Document'));
cuerpo = cuerpo.replace(/function tablaImagenes[\s\S]*?\n}\n/, '')
  .replace(/\.\.\.CU\.map\(c => new Paragraph[^\n]*\n/, "vinetas(CU.map(c => [c.id + ': ', c.nombre])),\n");
const contenido = []; const add = (...x) => x.flat(Infinity).forEach(e => contenido.push(e));
eval(datos + cuerpo);
for (let i = 0; i < contenido.length; i++) {
  if (typeof contenido[i] !== 'string' || !contenido[i].startsWith('%KEEP%')) continue;
  const tit = contenido[i].slice(6), sig = contenido[i + 1] || '';
  if (sig.startsWith('\\begin{figure}[H]')) { contenido[i + 1] = sig.replace('\\begin{figure}[H]', `\\begin{figure}[H]{\\raggedright ${tit}\\par\\smallskip}`); contenido[i] = ''; }
  else contenido[i] = `\\Needspace{8\\baselineskip}\n${tit}\n\n`;
}

const caratula = String.raw`\begin{titlepage}\centering
{\fontspec{Times New Roman}\bfseries\large “UNIVERSIDAD AUTÓNOMA GABRIEL RENÉ MORENO”\\[2pt]
FACULTAD DE INGENIERÍA DE CIENCIAS DE LA COMPUTACIÓN Y\\ TELECOMUNICACIONES\par}
\vspace{0.8cm}\includegraphics[width=6.2cm]{${copia(path.join(W, 'escudo-ficct.png'))}}\par\vspace{0.7cm}
{\bfseries\Large GRUPO 4\par}\vspace{0.5cm}
{\bfseries\Large “Sistema de Información Geográfica web para\\ localizar y consultar las Oficinas Administrativas\\ del Vicerrectorado de la UAGRM”\par}
\vspace{1.3cm}\raggedright
\textbf{MATERIA:} Sistemas de Información Geográfica - INF442-SA\\[4pt]
\textbf{DOCENTE:} Ing. Franklin Calderón Flores\\[4pt]
\textbf{ESTUDIANTES:}\par\vspace{14pt}\centering
\renewcommand{\arraystretch}{1.5}
\begin{tabular}{|p{8.2cm}|>{\centering\arraybackslash}p{4cm}|}\hline
\rowcolor[HTML]{D6E4EA}\textbf{NOMBRE COMPLETO} & \textbf{REGISTRO} \\\hline
Alaca Pedro & 222007281 \\\hline Corrales Ferrel Brad Alexander & 222049251 \\\hline Fernandez Jose Alberto & 222008301 \\\hline
Otsubo Alurralde Carlos Diego & 221086382 \\\hline Quenta Callejas Yohan Sebastian & 222009462 \\\hline
\end{tabular}\vfill
{\fontspec{Times New Roman}\bfseries\large SANTA CRUZ – BOLIVIA\par}
\vspace{1cm}
\end{titlepage}
`;

const tex = String.raw`\documentclass[11pt,a4paper,oneside]{report}
\usepackage[a4paper,margin=2.5cm]{geometry}
\usepackage{fontspec}\setmainfont{Arial}\setmonofont{Menlo}
\usepackage[spanish,es-noshorthands,es-tabla]{babel}
\usepackage[table]{xcolor}\usepackage{graphicx,array,longtable,float,caption,enumitem,fvextra,titlesec}
\usepackage[hidelinks]{hyperref}\usepackage{xurl,needspace}\usepackage{setspace}\onehalfspacing
\setlength{\parindent}{0pt}\setlength{\parskip}{6pt}
\titleformat{\chapter}[block]{\bfseries\huge}{}{0pt}{}\titlespacing*{\chapter}{0pt}{0pt}{18pt}
\titleformat{\section}{\bfseries\Large}{}{0pt}{}\titleformat{\subsection}{\bfseries\large\color{darkgray}}{}{0pt}{}
\setlist{itemsep=2pt,topsep=4pt}
\addto\captionsspanish{\renewcommand{\contentsname}{\centering ÍNDICE}}
\begin{document}
${caratula}\tableofcontents\clearpage
${contenido.join('\n')}
\end{document}
`;
fs.writeFileSync(path.join(OUT, 'informe.tex'), tex);
console.log('OK', nimg, 'imágenes');
