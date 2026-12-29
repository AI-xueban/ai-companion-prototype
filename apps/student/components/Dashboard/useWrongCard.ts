import { useRef } from 'react';

export function useWrongCard() {
  const animation=useRef<Animation|null>(null);

  function resetShake(){
    animation.current?.cancel();
    animation.current=null;
  }

  function shake(card:HTMLButtonElement){
    // 连点时从头播放，只让最后点错的字卡摇动。
    resetShake();
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    animation.current=card.animate(reduced
      ? [{outline:'3px solid #b53521'},{outline:'3px solid transparent'}]
      : [
          {transform:'none'},
          {transform:'translateX(-5px) rotate(-6deg)'},
          {transform:'translateX(5px) rotate(6deg)'},
          {transform:'translateX(-3px) rotate(-4deg)'},
          {transform:'translateX(2px) rotate(2deg)'},
          {transform:'none'}
        ],{duration:360,easing:'ease-in-out'});
  }

  return {shake,resetShake};
}
