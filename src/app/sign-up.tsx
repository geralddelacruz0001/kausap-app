import { useState } from 'react';
import { ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { Button, Chips, ErrorNotice, styles } from '../components/ui';
import { COUNTRIES, PROVINCES } from '../domain/places';
import type { SignUpInput } from '../domain/schemas';
import { useAction } from '../hooks/useAsync';
import { useSession } from '../state/session';

const AVATARS = ['🦉', '🐶', '🐸', '🦁', '🐧'].map((a) => [a, a] as const);
const TOPICS = (['trabaho', 'pamilya', 'pag-ibig', 'pera', 'pag-aaral', 'iba pa'] as const).map((t) => [t, t] as const);

export default function SignUp() {
  const { api, setMe } = useSession();
  const { run, busy, error } = useAction();
  const [form, setForm] = useState<SignUpInput>({
    displayName: '', avatar: '🦉', birthdate: '', role: 'share', accountType: 'personal',
    topic: 'trabaho', countryCode: 'PH', provinceCode: 'CAV', address: null, showAddress: false,
  });
  const set = <K extends keyof SignUpInput>(k: K, v: SignUpInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const business = form.accountType === 'business';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Display name (pwedeng hindi totoo)</Text>
      <TextInput style={styles.input} value={form.displayName} maxLength={30}
        onChangeText={(v) => set('displayName', v)} placeholder="hal. Bituin" />
      <Chips options={AVATARS} value={form.avatar} onChange={(v) => set('avatar', v)} />

      <Text style={styles.label}>Birthdate (18+ lang; hindi ipapakita)</Text>
      <TextInput style={styles.input} value={form.birthdate} maxLength={10}
        onChangeText={(v) => set('birthdate', v)} placeholder="YYYY-MM-DD" />

      <Text style={styles.label}>Gusto kong...</Text>
      <Chips options={[['share', 'Maglabas'], ['listen', 'Makinig']] as const} value={form.role}
        onChange={(v) => set('role', v)} />
      <Text style={styles.label}>Paksa</Text>
      <Chips options={TOPICS} value={form.topic} onChange={(v) => set('topic', v)} />

      <Text style={styles.label}>Uri ng account</Text>
      <Chips options={[['personal', 'Personal'], ['business', 'Business']] as const} value={form.accountType}
        onChange={(v) => setForm((f) => ({ ...f, accountType: v, showAddress: false }))} />

      <Text style={styles.label}>Bansa</Text>
      <Chips options={Object.entries(COUNTRIES).map(([k, c]) => [k, c.name] as const)} value={form.countryCode}
        onChange={(v) => setForm((f) => ({ ...f, countryCode: v, provinceCode: v === 'PH' ? 'CAV' : null }))} />
      {form.countryCode === 'PH' ? (
        <>
          <Text style={styles.label}>Probinsya</Text>
          <Chips options={Object.entries(PROVINCES).map(([k, p]) => [k, p.name] as const)}
            value={form.provinceCode ?? ''} onChange={(v) => set('provinceCode', v)} />
        </>
      ) : null}

      <Text style={styles.label}>Address (opsyonal, pribado)</Text>
      <TextInput style={styles.input} value={form.address ?? ''} maxLength={200}
        onChangeText={(v) => set('address', v || null)} />
      {business ? (
        <View style={styles.row}>
          <Switch value={form.showAddress} onValueChange={(v) => set('showAddress', v)} />
          <Text>Ipakita ang business address</Text>
        </View>
      ) : null}

      <ErrorNotice error={error} />
      <Button title={busy ? 'Sandali...' : 'Gumawa ng account'} disabled={busy}
        onPress={() => run(async () => setMe(await api.signUp(form)))} />
    </ScrollView>
  );
}
