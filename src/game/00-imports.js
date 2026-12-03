import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// fotografické textury CC0 z polyhaven.com (zmenšené, viz src/assets/tex/README.md)
import TX_asphC from '/src/assets/tex/asphalt_c.jpg';
import TX_asphN from '/src/assets/tex/asphalt_n.jpg';
import TX_asphR from '/src/assets/tex/asphalt_r.jpg';
import TX_pavC from '/src/assets/tex/paving_c.jpg';
import TX_pavN from '/src/assets/tex/paving_n.jpg';
import TX_pavR from '/src/assets/tex/paving_r.jpg';
import TX_grassC from '/src/assets/tex/grass_c.jpg';
