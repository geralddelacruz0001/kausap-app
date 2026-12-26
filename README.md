# Kausap (sample app, demo mode)

## Patakbuhin
1. I-install ang Node.js (LTS, 22 o mas bago) sa computer at ang **Expo Go** sa phone.
2. Sa folder na ito: `npm install`
3. `npx expo start`, tapos i-scan ang QR code (parehong Wi-Fi ang computer at phone).
   - Kapag sinabing hindi tugma ang Expo Go, i-update ito (Expo SDK 58 ang project).
   - Sa browser: pindutin ang `w`. Simpleng preview lang ang mapa sa web.

Mga check: `npm run typecheck` at `npm test`

## Ayos ng code
| Folder | Laman |
|---|---|
| `src/app` | Mga screen (Expo Router) |
| `src/core` | Error types, middleware, logger |
| `src/domain` | Rules: validation, lokasyon, crisis keywords |
| `src/data` | `Repository` interface at demo backend |
| `src/services` | `api.ts`: lahat ng function ay dumadaan sa middleware |
| `supabase` | Database schema na may Row Level Security at test nito |

Daloy: screen → api → error mapping → logging → access → rate limit → validation → retry/timeout (pagbasa lang) → repository

## Mahalaga: demo pa lang ito
- Nasa memory ang data; nawawala kapag ni-reload. Walang totoong login.
- Simulated ang ID verification. Huwag maglagay ng totoong ID.
- Sample users lang ang nasa mapa, at awtomatiko silang tumatanggap at sumasagot.
- Ang middleware sa app ay hindi sapat na security. Ang totoong proteksyon ay ang `supabase/schema.sql` sa server.
- Hindi pa nakakonekta ang app sa Supabase.

## Bago buksan sa publiko
- `SupabaseRepository` at login (email o phone OTP), account recovery
- Third-party ID verification (webhook ang magtatakda ng `id_status`)
- Admin panel para sa reports at moderation; suspendihin ang lumabag
- Kumpletong listahan ng bansa at probinsya
- Google Maps API key para sa sariling Android build
- Privacy policy at consent (RA 10173), pagbura ng account
"# kausap-app" 
