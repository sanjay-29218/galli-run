import {treeGeometry} from './trees.js'

const geometry=treeGeometry()
self.postMessage(geometry,[geometry.array.buffer])
