// STILLE GRACHTEN — one narrow canal house at night, one lit window. In the black water the
// reflection is wrong: another window burns there, with someone standing in it.
import type { Film } from '../../data/types';
import { FAM, footer, grainDef, grainRect, ider, lin, rad, r, svgRoot, text } from '../kit';

export function stilleGrachten(f: Film): string {
  const id = ider(f);
  const [ink, sage, cream] = f.palette;
  const WL = 336; // waterline
  const house = (litA: [number, number], fig: boolean) => {
    let w = '';
    for (let fl = 0; fl < 5; fl++) for (let c = 0; c < 3; c++) {
      const x = 134 + c * 46, y = 116 + fl * 42;
      const lit = fl === litA[0] && c === litA[1];
      w += `<rect x="${x}" y="${y}" width="40" height="${fl === 4 ? 40 : 32}" fill="${lit ? `url(#${id('win')})` : '#07100c'}" stroke="#233a2e" stroke-width="2"/>`;
      if (!lit) w += `<path d="M${x + 20} ${y}v${fl === 4 ? 40 : 32}M${x} ${y + 14}h40" stroke="#1b2c23" stroke-width="1.5"/>`;
      else w += `<path d="M${x + 20} ${y}v32M${x} ${y + 14}h40" stroke="#5b4a2a" stroke-width="1.5"/>${fig ? `<path d="M${x + 14} ${y + 32}v-12q0-5 4-6a4.5 4.5 0 1 1 4 0q4 1 4 6v12z" fill="#0a0806"/>` : ''}`;
    }
    return `<path d="M20 ${WL}V120l20-30 20 30v-10h22v-34l14-16 14 16v34h10V${WL}z" fill="#0b1510"/><path d="M286 ${WL}V100h28V70l18-20 18 20v30h22V${WL}z" fill="#0a130f"/>
<path d="M124 ${WL}V104l14-8V60q0-24 18-34l44-22 44 22q18 10 18 34v36l14 8V${WL}z" fill="#13221b"/>
<path d="M124 104l14-8V60q0-24 18-34l44-22 44 22q18 10 18 34v36l14 8" fill="none" stroke="${cream}" stroke-width="1.6" opacity=".7"/>
<circle cx="200" cy="62" r="14" fill="#c9c2ae" stroke="#233a2e" stroke-width="2"/><path d="M200 62v-10M200 62l7 4" stroke="#0b1510" stroke-width="2" stroke-linecap="round"/>
${w}<rect x="180" y="300" width="40" height="${WL - 300}" fill="#050b08"/><path d="M174 300h52" stroke="${sage}" stroke-width="2" opacity=".5"/>`;
  };
  const defs = [
    lin(id('sky'), [[0, '#030806'], [0.5, '#1a2e25'], [1, '#3d5a4b']]),
    rad(id('moon'), [[0, '#f4efdf'], [0.18, cream, 0.9], [0.22, sage, 0.35], [1, sage, 0]]),
    rad(id('win'), [[0, '#fff6dc'], [0.6, cream], [1, '#c9a86a']]),
    rad(id('halo'), [[0, cream, 0.4], [1, cream, 0]]),
    lin(id('wat'), [[0, '#0b1712'], [1, '#020403']]),
    lin(id('fog'), [[0, sage, 0], [0.5, sage, 0.22], [1, sage, 0]]),
    lin(id('rf'), [[0, '#fff', 0.8], [0.6, '#fff', 0.25], [1, '#fff', 0]]),
    `<mask id="${id('m')}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="600"><rect y="${WL}" width="400" height="230" fill="url(#${id('rf')})"/></mask>`,
    `<filter id="${id('rip')}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.01 0.09" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>`,
    grainDef(id('n'), 0.8, 0.6),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<circle cx="200" cy="120" r="200" fill="url(#${id('moon')})"/>
${house([1, 2], false)}
<circle cx="250" cy="174" r="70" fill="url(#${id('halo')})"/>
<rect y="${WL}" width="400" height="${600 - WL}" fill="url(#${id('wat')})"/>
<g mask="url(#${id('m')})"><g filter="url(#${id('rip')})" opacity=".75" transform="translate(0 ${2 * WL}) scale(1 -1)">${house([3, 0], true)}<circle cx="158" cy="262" r="40" fill="url(#${id('halo')})"/></g></g>
<rect y="${WL - 30}" width="400" height="60" fill="url(#${id('fog')})"/>
<path d="M0 ${WL}h400" stroke="${sage}" stroke-width=".8" opacity=".5"/>
${text(200, 30, 'ZOË LAMERS      WOUT HEEM', { size: 9.5, wt: 600, fill: cream, anchor: 'middle', ls: 3, op: 0.75 })}
${text(200, 430, 'Sommige huizen houden hun adem in.', { size: 13, fam: FAM.serif, italic: true, fill: sage, anchor: 'middle' })}
${text(200, 488, 'STILLE GRACHTEN', { size: 40, fam: FAM.serif, fill: cream, anchor: 'middle', len: 336, ls: 4 })}
${text(200, 510, 'EEN FILM VAN IRIS KALFF', { size: 8, wt: 700, fill: sage, anchor: 'middle', ls: 3 })}
${footer(f, 534, { fill: '#93ab9b', date: cream, op: 0.8 })}
${grainRect(id('n'), 0.5)}`;
  return svgRoot(f, defs, body);
}
