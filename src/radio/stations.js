// The dial. The first three keep the places of the old stations in saved settings.
export const STATIONS=[
  {name:'Off'},
  {name:'Radio Juhari',np:'रेडियो जुहारी',at:'91.4',kind:'Lok dohori'},
  {name:'Sanjhbatti',np:'साँझबत्ती',at:'94.2',kind:'Evening bhajan'},
  {name:'Dhime Khalah',np:'धिमे खलः',at:'96.8',kind:'Newar drums'},
  {name:'Jhyal FM',np:'झ्याल एफएम',at:'99.7',kind:'Nepali rock and pop'},
  {name:'Tal Kinar',np:'ताल किनार',at:'102.3',kind:'Lakeside lo-fi'},
  {name:'Raat Baki',np:'रात बाँकी',at:'105.9',kind:'Dance'}
]
export const stations=STATIONS.map(s=>s.name)
