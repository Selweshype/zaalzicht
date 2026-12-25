// Shared data contracts. Owned by the lead. Builders read these; they do not change them.

export type Format = '2D' | '3D' | 'IMAX' | 'Dolby Atmos' | '4DX';

export interface Film {
  id: string;            // slug, e.g. 'neonregen'
  title: string;         // Dutch title shown in the UI
  tagline: string;       // one line, Dutch
  synopsis: string;      // 2–3 sentences, Dutch
  genres: string[];      // Dutch genre names
  minutes: number;
  rating: 'AL' | '6' | '9' | '12' | '14' | '16' | '18' | ''; // Kijkwijzer age; '' = not known
  language: string;      // e.g. 'Nederlands gesproken', 'Engels, NL ondertiteld'
  director: string;      // fictional
  cast: string[];        // fictional
  year: number;
  score: number;         // demo audience score 0–10
  palette: [string, string, string]; // poster colours: dominant, support, accent
  motif: string;         // short art direction cue for poster + screen art
  posterUrl?: string;    // picture file instead of the drawn poster (real films)
  stillUrl?: string;     // picture file for the cinema screen (real films)
  stillPreview?: string; // 12 x 5 colours of that picture as hex, shown while it loads
}

export interface Cinema {
  id: string;
  name: string;          // fictional cinema name
  area: string;          // real Amsterdam neighbourhood
  address: string;       // fictional street address
  distanceKm: number;    // demo distance from Amsterdam Centraal
  travel: string;        // e.g. '12 min fiets'
  amenities: string[];
  halls: Hall[];
}

export interface RowSpec {
  label: string;         // 'A' is closest to the screen
  seats: number;         // seat count in this row
  offset?: number;       // lateral shift in seat widths (positive = to the right as seen from the seats)
  gaps?: number[];       // seat numbers AFTER which an aisle gap of one seat width follows
  kind?: 'standard' | 'love' | 'premium' | 'wheelchair';
}

export interface Hall {
  id: string;            // unique, e.g. 'lumen-1'
  name: string;          // 'Zaal 1'
  formats: Format[];
  rows: RowSpec[];
  seatWidth: number;     // metres
  rowDepth: number;      // metres, front-to-back pitch
  riser: number;         // metres, height step per row (stadium seating)
  firstRowDistance: number; // metres from screen plane to row A eye position
  screen: { width: number; height: number; bottom: number; curve: number }; // metres; curve 0 = flat
  roomWidth: number;     // metres, wall to wall
  wallColor: string;     // hex, for the 3D room
  seatColor: string;     // hex, seat upholstery
}

export interface Showing {
  id: string;            // unique, e.g. 's-neonregen-lumen-1-20261215-1930'
  filmId: string;
  cinemaId: string;
  hallId: string;
  date: string;          // 'YYYY-MM-DD' local
  time: string;          // 'HH:MM'
  format: Format;
  price: number;         // euro
  language: 'OV' | 'NL';
  occupancy: number;     // 0–1 share of seats sold (demo). Use getOccupied(showing) for seat ids.
  // Only with real showtimes (test version):
  hallTag?: string;      // 'IMAX', '4DX', 'Dolby', 'EPIC' when the cinema puts it in the hall's name
  spoken?: string;       // 'Engels, NL ondertiteld'
  soldOut?: boolean;
  ticketUrl?: string;    // the cinema's own ticket page
}

/** One real week of showtimes, written by tools/real_films.py. */
export interface RealWeek {
  updated: string;       // 'YYYY-MM-DDTHH:MM', Amsterdam time
  day: string;           // first day of the week in the data
  cinemas: { id: string; name: string; chain: string; address: string; km: number }[];
  halls: [cinema: number, name: string][];
  shows: [film: number, hall: number, date: string, time: string, language: 'OV' | 'NL', spoken: string, soldOut: 0 | 1, link: string][];
}

export interface SeatInfo {
  id: string;            // 'F12'
  row: string;           // 'F'
  rowIndex: number;      // 0 = row A
  number: number;        // seat number within the row, 1-based, left to right as seen facing the screen
  kind: NonNullable<RowSpec['kind']>;
  // Room coordinates in metres. Origin: centre of the screen's bottom edge projected to the floor of row A level.
  // x: right (as seen facing the screen), y: up, z: away from the screen (towards the back).
  x: number;
  floorY: number;        // floor height under this seat
  eyeY: number;          // seated eye height (floor + 1.15)
  z: number;
  // Viewing metrics
  distance: number;      // metres from eye to screen centre
  hAngle: number;        // degrees the screen spans horizontally from this seat
  offAxis: number;       // degrees off the centre line
  vAngle: number;        // degrees up to screen centre
  score: number;         // 0–100 'kijkscore'
}
