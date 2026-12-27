// Coordinates are for the game world, never the visitor's location.
const url='https://api.open-meteo.com/v1/forecast?latitude=27.706&longitude=85.31&current=temperature_2m,precipitation,weather_code,cloud_cover,is_day&timezone=Asia%2FKathmandu&forecast_days=1'
const nptTime=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kathmandu',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date())
let cached=null
export async function sampleWeather(signal){
  if(!cached||Date.now()-cached.saved>12*60*1000){
    const result=await fetch(url,{signal,referrerPolicy:'no-referrer'})
    if(!result.ok)throw Error('Weather request failed')
    const data=await result.json(),c=data.current
    const stamp=Date.parse(c?.time+'+05:45')
    if(![stamp,c?.temperature_2m,c?.is_day,c?.precipitation,c?.cloud_cover].every(Number.isFinite)||Math.abs(Date.now()-stamp)>60*60*1000)throw Error('Stale weather')
    cached={saved:Date.now(),c}
  }
  const {c}=cached
  return {night:1-c.is_day,wet:c.precipitation>0?1:0,cloud:c.cloud_cover*.01,label:nptTime()+' NPT · '+Math.round(c.temperature_2m)+'°C · '+(c.precipitation>0?'Rain':c.cloud_cover>65?'Cloudy':'Fair')+' · Open-Meteo'}
}
