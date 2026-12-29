// The big map's own script: list, search, card, names and filters. It is kept out of the first
// download and loaded a moment after Play (src/atlas.js). scripts/build.mjs hands it the modules
// named here from the running game instead of packing a second copy of them.
export {placeGuide} from './atlas-guide.js'
export {mapSheet,filters} from './map-draw.js'

import {neighbourhood} from './jobs-story.js'
import {jobBook} from './jobs-book.js'
globalThis.galliChapters?.(neighbourhood,jobBook)
