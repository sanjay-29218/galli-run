// Settings > Steering sensitivity, 1 being the game's own feel. `quick` is how fast the bars or
// the wheel follow the keys, `reach` how hard the tyres may turn at speed. The turning circle at
// walking pace belongs to the vehicle and stays. Auto and the tests without them get 1 and 1.
export const steeringFeel=(s=1)=>({quick:1.6*s,reach:Math.min(1.6,.75+.4*s)})
