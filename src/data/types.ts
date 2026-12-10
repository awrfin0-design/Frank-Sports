/**
 * Domain types. In production these are generated from the Supabase schema
 * (`supabase gen types typescript`) and shared with the Next.js web app, so web
 * and mobile can never disagree about the shape of a court or a match.
 */
export type Surface = 'hard' | 'clay' | 'grass';

export type Court = {
  id: string;
  name: string;
  neighborhood: string;
  surface: Surface;
  courts: number;
  lights: boolean;
  free: boolean;
  rating: number;
  reviews: number;
  distanceKm: number;
  coordinate: { latitude: number; longitude: number };
  playersNow: number;
  amenities: string[];
  nextSlots: string[];
  about: string;
};

export type Player = {
  id: string;
  name: string;
  level: number;
  style: 'casual' | 'competitive';
  distanceKm: number;
  matches: number;
  reliability: number; // % of matches shown up for
  hue: [string, string]; // avatar gradient
  online: boolean;
  homeCourtId: string;
  bio: string;
  availability: string;
  plays: string[];
};

export type MatchStatus = 'confirmed' | 'incoming' | 'sent';

export type Match = {
  id: string;
  playerId: string;
  courtId: string;
  when: string; // display string, e.g. "Thu · 6:30 PM"
  dayLabel: string; // e.g. "THU"
  dayNum: string; // e.g. "12"
  format: 'Singles' | 'Doubles' | 'Rally';
  status: MatchStatus;
};

export type Message = {
  id: string;
  from: 'me' | 'them';
  text: string;
  at: string;
};

export type Conversation = {
  id: string;
  playerId: string;
  unread: number;
  messages: Message[];
};
