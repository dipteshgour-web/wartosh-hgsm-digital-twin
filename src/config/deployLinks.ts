export type ProofDay = 'day1' | 'day2' | 'day3' | 'day4' | 'day5';

export const DEPLOY_LINKS: Record<ProofDay, string> = {
  day1: 'https://deployday1-ipgp2xr50-wartosh.vercel.app',
  day2: 'https://deployday2-qdqieou5q-wartosh.vercel.app',
  day3: 'https://deployday3-ntt838kfm-wartosh.vercel.app',
  day4: 'https://deployday4-2tujo5qqv-wartosh.vercel.app',
  day5: 'https://deployday5-o95abiqwg-wartosh.vercel.app',
};

export type LoiStatus = 'Not started' | 'In discussion' | 'LOI signed' | 'Pilot active';

export const DEFAULT_FIELD_STATE: {
  discoveryNotes: string;
  loiStatus: LoiStatus;
  loiNotes: string;
} = {
  discoveryNotes: '',
  loiStatus: 'Not started',
  loiNotes: '',
};
