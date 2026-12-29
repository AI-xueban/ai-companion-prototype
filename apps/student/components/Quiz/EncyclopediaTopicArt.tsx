import React from 'react';

// 每个主题使用独立的小场景，缩放时保留画面中心。
const scenes: Record<string, React.ReactNode> = {
  动物世界: <>
    <path fill="#5bc88f" d="M0 94Q48 36 119 93T280 44V132H0Z"/>
    <path fill="#299f79" d="M0 49Q55 117 152 103T280 65V132H0Z"/>
    {[0, 1].map(side => <g key={side} transform={side ? 'translate(280) scale(-1 1)' : undefined}>
      <path d="M34 135 55 -8M72 128 69 0" stroke="#479e55" strokeWidth="9"/>
      <path d="m32 103 13 2m-7-44 13 2m-7-46 13 2m6 19h13m-12 44h13" stroke="#b4e46b" strokeWidth="3"/>
      <path fill="#1b9165" d="M48 55Q5 50 4 12Q39 23 48 55M67 40Q82 4 113 12Q104 33 67 40"/>
      <path fill="#96d846" d="M45 65Q8 58 0 90Q22 93 45 65M66 77Q66 43 93 40Q92 65 66 77"/>
      <circle cx="94" cy="44" r="20" fill="#243956"/>
    </g>)}
    <path fill="#fffdf5" d="M77 94C77 7 203 7 203 94C203 152 77 152 77 94"/>
    {[0,1].map(side => <g key={side} transform={side ? 'translate(280) scale(-1 1)' : undefined}>
      <ellipse cx="112" cy="83" rx="15" ry="20" transform="rotate(33 112 83)" fill="#253954"/>
      <circle cx="115" cy="81" r="6" fill="#111d31"/><circle cx="117" cy="79" r="3.2" fill="white"/>
      <ellipse cx="99" cy="102" rx="9" ry="4" fill="#ffb0a1"/>
      <path fill="#087f67" d="M0 100Q42 79 83 136H0"/>
      <path fill="#76d558" d="M44 129Q44 92 23 82Q58 83 64 129M58 130Q75 89 108 106Q83 111 74 133"/>
    </g>)}
    <path fill="#253954" d="M131 94Q140 90 149 94Q147 103 140 103Q133 103 131 94"/>
    <path d="M129 106Q140 117 151 106" fill="none" stroke="#253954" strokeWidth="3" strokeLinecap="round"/>
  </>,
  自然地理: <>
    <circle cx="206" cy="36" r="28" fill="#fff5b5"/>
    <path fill="#fff" opacity=".84" d="M0 52Q8 35 25 38Q52 5 73 42Q97 39 99 52ZM198 65Q202 51 220 53Q239 31 257 51Q272 49 280 62Z"/>
    <path fill="#508ed8" d="M-10 99 70 44 92 64 140 5 196 76 225 52 290 101Z"/>
    <path fill="#3057ae" d="m140 5-2 43 42 45 26-5Z"/>
    <path fill="#fff" d="m94 62 46-57 47 60-31-17-7 11-16-21-13 17-6-4ZM45 61l25-17 22 20-21-8-5 5-5-4Z"/>
    <path fill="#379c90" d="M0 66 95 93 193 96 280 65V130H0Z"/>
    <path fill="#99df63" d="M0 80Q120 114 280 82V130H0Z"/>
    <path fill="#46befa" d="M111 94C80 104 207 100 124 111Q71 117 72 130H186C224 103 84 103 159 94Z"/>
    {[17,38,55,219,246,266].map((x,i) => <path key={x} transform={`translate(${x},${[98,109,99,105,106,93][i]}) scale(${i%2 ? .9 : .64})`} fill="#106e6c" d="M-17 0-7-19H-13L0-52 13-19H7L17 0Z"/>)}
  </>,
  人文历史: <>
    <circle cx="195" cy="44" r="32" fill="#fff5bf"/>
    <path fill="#fff" opacity=".63" d="M3 52Q13 36 25 39Q44 15 66 39Q88 35 98 52ZM192 71Q208 54 222 58Q235 41 257 57Q278 55 290 71Z"/>
    <path fill="#fdc44f" d="M0 87Q85 65 280 89V132H0Z"/>
    <path fill="#e18b30" d="M148 102 201 46 266 102Z"/>
    <path fill="#ffdc6d" d="M148 102 201 46 218 102Z"/>
    <path fill="#c07331" d="M33 108 132 15 225 108Z"/>
    <path fill="#ffe17e" d="M33 108 132 15 154 108Z"/>
    <path d="M107 42H138M92 56H142M76 71H145M60 86H149M113 42V56M128 56V71M98 71V86M118 86V105M83 86V103" stroke="#efb646" strokeWidth="3"/>
    <path fill="#ffd563" d="M0 97Q122 123 280 88V130H0Z"/>
    <path fill="#ef9e3c" d="M0 95Q103 93 230 130H0Z"/>
    <path d="M19 123Q43 76 32 46" stroke="#964b23" strokeWidth="9" fill="none"/>
    <path fill="#208354" d="M32 48Q-8 36-13 84Q7 57 32 51Q36 73 69 76Q60 49 32 48"/>
    <path fill="#58b96e" d="M32 49Q46 20 85 39Q59 37 34 51Q17 26-8 24Q25 12 32 49"/>
  </>,
  生活科学: <>
    <g fill="none" stroke="#fff" opacity=".45" strokeWidth="3">
      <path d="M-4 63 32 43 68 63V104L32 124-4 104ZM68 63 91 50M226 22 263 45 263 85 226 107 190 85V45ZM263 45 286 30"/>
      <circle cx="32" cy="43" r="7" fill="white"/><circle cx="263" cy="85" r="8" fill="white"/>
    </g>
    <path fill="#fff" stroke="#3084c6" strokeWidth="3" d="M118 27V55L83 105Q74 121 94 121H186Q205 121 197 105L162 55V27Z"/>
    <rect x="110" y="17" width="60" height="14" rx="7" fill="#d3efff" stroke="#3084c6" strokeWidth="3"/>
    <path fill="#4074ff" d="M113 75Q125 68 142 74T168 74L191 107Q196 115 184 115H96Q84 115 91 107Z"/>
    <path fill="#98e9ff" d="M125 34H135V55L125 66Z"/>
    <g fill="#f5ffff"><circle cx="127" cy="94" r="6"/><circle cx="154" cy="86" r="4"/><circle cx="164" cy="104" r="6"/></g>
    <g fill="#f4ff89"><circle cx="79" cy="34" r="10"/><circle cx="192" cy="55" r="7"/><circle cx="211" cy="26" r="5"/></g>
  </>,
  太空探索: <>
    <path d="M-10 124Q15 80 88 113T216 98Q260 74 305 83V140H0" fill="#8278ed"/>
    <g fill="#fffad5">
      <path d="M47 15 50 26 61 29 50 32 47 43 44 32 33 29 44 26ZM230 74 233 86 245 89 233 92 230 104 227 92 215 89 227 86Z"/>
      <circle cx="12" cy="62" r="3"/><circle cx="58" cy="86" r="3"/><circle cx="85" cy="22" r="2"/><circle cx="262" cy="20" r="3"/>
    </g>
    <g transform="rotate(-21 140 65)">
      <circle cx="140" cy="65" r="49" fill="#fa897b"/>
      <path fill="#ffca6c" d="M93 51A49 49 0 0 1 189 65Q160 51 93 51M92 71Q125 61 188 76L181 92Q120 83 98 90Z"/>
      <path d="M96 51C-25 74 306 85 184 51" stroke="#ffebb5" strokeWidth="9" fill="none"/>
      <path d="M115 35Q130 23 148 27" stroke="#fff1b4" strokeLinecap="round" strokeWidth="6" fill="none"/>
    </g>
  </>,
};

export function TopicArt({ topic }: { topic: string }) {
  return <svg aria-hidden="true" viewBox="0 0 280 125" preserveAspectRatio="xMidYMid slice">
    {scenes[topic]}
  </svg>;
}
