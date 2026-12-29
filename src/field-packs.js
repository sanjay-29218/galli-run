// The field recordings travel in three packs, so that one's own street, engine and horns do not
// wait for the monks of Boudha. scripts/field-pack.mjs packs by the same list; what is not named
// here goes with the last one.
const groups={
  'sounds-town':'square market lane workshop junction coo flutter crow bark0 bark1 bark2 dogs temple tea shutter sweep hammer bell flag night wind tap missionStart done pickup',
  'sounds-drive':'motorcycle bikeRev vespa vespaRev sedan petrolRev diesel busRev tempo motorWhir chain classic classicRev road pave rough '+
    'startCar startTruck startBike shift skid gravel brakes airBrake horn peep0 peep1 peep2 scoot tune traffic toot doorOpen doorClose slap mount dismount cabin static'
}
export const packNames=[...Object.keys(groups),'sounds-land']
const home=Object.fromEntries(Object.entries(groups).flatMap(([pack,list])=>list.split(' ').map(key=>[key,pack])))
export const packOf=key=>home[key]??'sounds-land'
