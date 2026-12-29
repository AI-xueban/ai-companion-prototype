import React from 'react';

export const takeoffMs = 1200;
const colors = {
  blue: ['#40caff', '#197aff', '#1553dd'],
  sky: ['#96f6ff', '#36c6ff', '#0996fa'],
  gold: ['#fff49d', '#ffda26', '#ffae0a'],
  snow: ['#ffffff', '#f8fdff', '#cceaff'],
};
const bands = ['blue', 'sky', 'snow', 'gold', 'blue', 'sky', 'snow', 'gold'] as const;
const delays = [90, 40, 110, 10, 70, 0, 120, 60];
const curve = 'M-150 150 C450 240 705 -265 1350 -150';

export function EncyclopediaTakeoff() {
  const id = React.useId().replace(/:/g, '');
  return <svg className="enc-takeoff" viewBox="0 0 1200 720" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      {Object.entries(colors).map(([name, stops]) =>
        <linearGradient id={id + name} key={name} x1="0" y1="-240" x2="65" y2="215" gradientUnits="userSpaceOnUse">
          {stops.map((color, i) => <stop key={color} offset={i / 2} stopColor={color}/>)}
        </linearGradient>
      )}
      <path id={id + 'star'} d="M0-26Q3-3 21 0Q3 3 0 26Q-3 3-21 0Q-3-3 0-26"/>
    </defs>
    {/* 同一弧线上依次铺开、收走，带与带之间留出重叠，换页时完全盖住画面。 */}
    {bands.map((color, i) => <g key={i} transform={`translate(0 ${i * 164 - 210})`}
      fill="none" strokeLinecap="round" className="enc-ribbon"
      style={{ animationDuration: takeoffMs * .9 + 'ms', animationDelay: delays[i] + 'ms' }}>
      <path d={curve} pathLength="100" stroke={`url(#${id + color})`} strokeWidth="224"/>
      <path d={curve} pathLength="100" transform="translate(0 -83)" stroke="#fff" strokeOpacity=".45" strokeWidth="10"/>
      <path d={curve} pathLength="100" transform="translate(0 -65)" stroke="#fff" strokeOpacity=".36" strokeWidth="3"/>
    </g>)}
    <g className="enc-ribbon-glints" style={{ animationDuration: takeoffMs + 'ms' }} fill="white">
      {[[95, 370], [158, 325], [335, 75], [452, 578], [503, 534], [770, 238], [864, 190], [1030, 572], [1120, 62]].map(([x, y], i) =>
        <use key={x} href={'#' + id + 'star'} transform={`translate(${x} ${y}) scale(${[1.2, .58, .8][i % 3]})`}/>
      )}
    </g>
  </svg>;
}
