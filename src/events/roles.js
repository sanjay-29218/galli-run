// Who walks in these scenes: an avatar of the city, its dyes and what it carries.
// up/low dye shirt and trousers; on F03 and M14 they are the cloth and its border.
const daura=0xe9e2d2,black=0x15141a,red=0xa3131f
export const roles={
  // Brass band of a wedding or a march: red jackets, white trousers.
  trumpet:{kind:'M07',up:red,low:0xe8e5dc,with:['bandcap','braid','trumpet']},
  tuba:{kind:'M07',up:red,low:0xe8e5dc,with:['bandcap','braid','tuba']},
  snare:{kind:'M07',up:red,low:0xe8e5dc,with:['bandcap','braid','snare','stick']},
  bassdrum:{kind:'M07',up:red,low:0xe8e5dc,with:['bandcap','braid','bassdrum','stick']},
  bandcymbals:{kind:'M07',up:red,low:0xe8e5dc,with:['bandcap','braid','cymbals']},
  // Newar dhime baja: black cap, white tapalan and suruwal, a sash.
  dhime:{kind:'M07',up:daura,low:daura,with:['kalotopi','patuka','dhime','stick']},
  bhusya:{kind:'M07',up:daura,low:daura,with:['kalotopi','patuka','cymbals']},
  newar:{kind:'M07',up:daura,low:daura,with:['kalotopi','patuka']},
  puller:{kind:'M07',up:0xdfd8c8,low:0x3b3f4a,with:['patuka']},
  puller2:{kind:'M07',up:0xa8322c,low:0x43403c,with:['topi']},
  puller3:{kind:'M07',up:0x3b5d86,low:0x2f3138},
  // Women of the valley in haku patasi, black with a red border.
  patasi:{kind:'F03',up:black,low:red},
  sari:{kind:'F03',up:0xa8142a,low:0xe3b04a},sari2:{kind:'F03',up:0x7c1f4e,low:0xd9a441},sari3:{kind:'F03',up:0x1f6a55,low:0xe0b552},
  bride:{kind:'F03',up:0xb00f22,low:0xf0c04a,with:['veil','marigold']},
  groom:{kind:'M07',up:daura,low:daura,with:['topi','dubo','patuka']},
  uncle:{kind:'M07',up:0x4a4640,low:0x37352f,with:['topi']},
  man:{kind:'M07',up:0x5b6f86,low:0x34363e},man2:{kind:'M07',up:0x8a5a3c,low:0x2d2f36},
  woman:{kind:'F14'},shawl:{kind:'F05'},young:{kind:'F08'},
  carrier:{kind:'M07',up:0x6a5a40,low:0x3a3630,with:['chhata']},
  boy:{kind:'C01'},boy2:{kind:'C02'},girl:{kind:'C03'},girl2:{kind:'C04'},
  lakhe:{kind:'M07',up:0x7a1518,low:0x1f5a3a,with:['lakhe','lakheskirt'],tall:1.04},
  monk:{kind:'M14'},hornmonk:{kind:'M14',with:['dungchen']},
  sadhu:{kind:'M14',up:0xc9500f,low:0xe08a2a,with:['sadhu']},sadhu2:{kind:'M14',up:0xd97a18,low:0xb8440c,with:['sadhu','trishul']},
  bakhuwoman:{kind:'F08',up:0xd9a7b8,low:0x45202c,with:['bakhu','pangden']},bakhugirl:{kind:'F08',up:0xe8dcc0,low:0x45202c,with:['bakhu']},
  bakhuman:{kind:'M07',up:0x5a2c22,low:0x3d2620,with:['furhat','khata']},
  flagman:{kind:'M07',up:0xe9e4d6,low:0x3a3c44,with:['bouddha']},flagman2:{kind:'M07',up:0xe9e4d6,low:0x3a3c44,with:['lungta']},
  pilgrim:{kind:'F03',up:0xc0392b,low:0xe9b949,with:['thali']},pilgrim2:{kind:'M07',up:0xcfc6b4,low:0x4a463e,with:['marigold']},
  tikaelder:{kind:'M07',up:daura,low:daura,with:['topi','tika']},tikawoman:{kind:'F03',up:0xa8142a,low:0xe3b04a,with:['tika']},tikaman:{kind:'M07',up:0x49617c,low:0x34363e,with:['tika']},
  kiteflyer:{kind:'M07',up:0xb4552d,low:0x33363f,with:['spool','tika']},
  batsman:{kind:'M07',up:0x2f6db0,low:0x2c2f38,with:['bat']},bowler:{kind:'M07',up:0xc23b3b,low:0x3a3d46},fielder:{kind:'M07',up:0x3f8a58,low:0x33363f},
  jarwoman:{kind:'F05',with:['gallon']},potwoman:{kind:'F03',up:0x31608c,low:0xd9c05a,with:['gagri']},
  mason:{kind:'M07',up:0x8a7a5c,low:0x4a4438,with:['bricks']},mate:{kind:'M07',up:0x7c4034,low:0x3d3a36,with:['patuka']},
  pujawoman:{kind:'F03',up:0xb3202c,low:0xe7ba4e,with:['thali']},
  player1:{kind:'M07',up:0xe94f9b,low:0x3f8fd0,with:['plasticcap']},player2:{kind:'M07',up:0xf0c52c,low:0xe0e0dc,with:['pichkari']},player3:{kind:'F08',up:0x57b35c,low:0xe5589f},player4:{kind:'F08',up:0xf08a2c,low:0x8c5cc4}
}
