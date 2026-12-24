import React from 'react';

// 只在地图上绘制少量近景动效，切章后随当前地图卸载。
export const RouteScenery=React.memo(function RouteScenery({chapter}:{chapter:number}){
  return <div className={'ir-scenery ir-weather-'+chapter} aria-hidden="true">
    {[9,24,39,54,71,85,95].map((x,i)=>
      <i key={x} style={{left:x+'%',top:(chapter===1?50+i%3*3:4+i%3*8)+'%',
        animationDelay:-(i*2.7)+'s',animationDuration:(chapter===1?3+i%3:8+i%4)+'s'}}/>
    )}
  </div>;
});
