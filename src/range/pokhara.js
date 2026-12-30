// Pokhara under the Annapurnas, the wall that stands closest to any city. x,z from Lakeside,
// 28.2096 N 83.9685 E, as in src/city.js. Alone (scripts/range-page.mjs) it has no map to know.
export const pokhara={
  grids:['rim','range'],floor:'rim',wild:!globalThis.POKHARA,zero:794.5,middle:[-500,-1500],
  box:[-36864,-55296,30720,18432],shadeCell:192,snowline:4500,
  clouds:[{grid:'range',height:2000,apart:5200,count:12,size:5200,least:17000},
    {grid:'rim',height:900,apart:3000,count:8,size:2200,least:8500}],
  plumes:{grid:'range',apart:6000,count:7}
}
