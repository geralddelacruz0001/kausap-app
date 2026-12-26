export const HOTLINES = [
  { label: 'NCMH Crisis Hotline (landline)', number: '1553' },
  { label: 'NCMH Crisis Hotline (mobile)', number: '0917-899-8727' },
  { label: 'Emergency', number: '911' },
];

// Simpleng panimula lang. Hindi nito mahuhuli ang lahat; kailangan pa rin ng report button at moderator.
const CRISIS = [
  /magpa(ka)?matay/i,
  /gusto\s+(ko\s+)?(na(ng)?\s+)?mamatay/i,
  /ayo(ko|kong)?\s+(na(ng)?\s+)?mabuhay/i,
  /saktan\s+(ang\s+)?sarili/i,
  /suicid/i,
  /kill(ing)?\s+myself/i,
  /want\s+to\s+die/i,
];

export const needsCrisisHelp = (text: string): boolean => CRISIS.some((r) => r.test(text));
