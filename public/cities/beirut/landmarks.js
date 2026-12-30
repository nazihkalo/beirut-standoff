// Beirut's hand-made landmarks outside downtown, one file for each part of town. (Downtown's own live in public/landmarks.)
import { sites as raouche } from '../../wide/landmarks/raouche.js';
import { sites as hamra } from '../../wide/landmarks/hamra.js';
import { sites as achrafieh } from '../../wide/landmarks/achrafieh.js';
import { sites as port } from '../../wide/landmarks/port.js';
import { sites as south } from '../../wide/landmarks/south.js';
import { sites as airport } from '../../wide/landmarks/airport.js';
export const sites = [raouche, hamra, achrafieh, port, south, airport].flat();
