import { z } from 'zod';
import { COUNTRIES, PROVINCES } from './places';

export function ageOn(birthdate: string, today: Date): number {
  const [y, m, d] = birthdate.split('-').map(Number) as [number, number, number];
  const hadBirthday =
    today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d);
  return today.getFullYear() - y - (hadBirthday ? 0 : 1);
}

const topic = z.enum(['trabaho', 'pamilya', 'pag-ibig', 'pera', 'pag-aaral', 'iba pa']);

export const signUpSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Kahit 2 letra ang display name.').max(30, 'Hanggang 30 letra lang.'),
    avatar: z.string().min(1),
    birthdate: z.iso.date('Gamitin ang format na YYYY-MM-DD.')
      .refine((v) => ageOn(v, new Date()) >= 18, 'Para sa 18 pataas lang ang app.'),
    role: z.enum(['share', 'listen']),
    accountType: z.enum(['personal', 'business']),
    topic,
    countryCode: z.string().refine((c) => c in COUNTRIES, 'Pumili ng bansa.'),
    provinceCode: z.string().nullable(),
    address: z.string().trim().max(200).nullable(),
    showAddress: z.boolean(),
  })
  .refine((v) => v.countryCode !== 'PH' || (v.provinceCode !== null && v.provinceCode in PROVINCES), {
    message: 'Pumili ng probinsya.',
  })
  .refine((v) => !v.showAddress || v.accountType === 'business', {
    message: 'Business account lang ang pwedeng magpakita ng address.',
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export const idSchema = z.object({ id: z.string().min(1) });
export const emptySchema = z.object({});
export const visibilitySchema = z.object({ visible: z.boolean() });
export const respondSchema = z.object({ id: z.string().min(1), accept: z.boolean() });
export const messageSchema = z.object({
  requestId: z.string().min(1),
  body: z.string().trim().min(1, 'Walang laman ang mensahe.').max(1000, 'Masyadong mahaba.'),
});
export const reportSchema = z.object({
  id: z.string().min(1),
  reason: z.enum(['pambabastos', 'scam', 'menor de edad', 'iba pa']),
});
