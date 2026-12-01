import {THREE, toCreasedNormals} from '../characters/world-api.mjs';

import {worldCoordinates} from './world3d-coordinates.mjs';
import {terrainMaterials, terrainUV} from './world3d-materials.mjs';
import {sculptCliff} from './world3d-surface-art.mjs';
import {dressConnector,dressRampLanding,isConnectorSurface} from './world3d-connector-art.mjs';

const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport']);
const screenBlockers = new Set(['cliff','riser','bank']);
function geometryFor(positions, key, fields, surfaceUVs, normals, art) {
