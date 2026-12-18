import { BoxGeometry, EdgesGeometry, LineBasicMaterial, MeshLambertMaterial } from 'three'
import { BLOCK_SIZE } from '../layout'
import { palette } from '../theme'

// Geometry and materials shared by all blocks.
export const blockGeometry = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE)
export const blockEdges = new EdgesGeometry(blockGeometry)

export const blockMaterial = new MeshLambertMaterial({ color: palette.face })
export const edgeMaterial = new LineBasicMaterial({ color: palette.line })
