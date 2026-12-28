import { HERO_STATS } from './rules/combat.js';

/*
  The heroes (the Character entity of the spec's data model): a key, a name, health and speed.
  Lobbies, matches and the arena name a hero by its key. Health and speed are the arena's own
  (HERO_STATS in rules/combat.js), so they change in one place.
*/
const NAMES = { archer: 'Archer', warrior: 'Warrior', druid: 'Druid' };

export const HEROES = Object.fromEntries(Object.entries(HERO_STATS).map(([key, { maxHp, speed }]) => (
    [key, { key, name: NAMES[key], maxHp, speed }]
)));

export const HERO_KEYS = Object.keys(HEROES);
