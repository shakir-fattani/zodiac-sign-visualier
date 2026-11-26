import type { BirthInput } from '../../src/astro/chart';

/** Fixture A: 1998-10-05 16:00, Karachi (Asia/Karachi, UTC+5). */
export const FIXTURE_A: BirthInput = {
  date: { year: 1998, month: 10, day: 5 },
  time: { hour: 16, minute: 0 },
  latitude: 24.8607,
  longitude: 67.0011,
  zone: 'Asia/Karachi',
};
