import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, CrisisCard, ErrorNotice, styles } from '../components/ui';
import { UserMap } from '../components/UserMap';
import type { PublicPin } from '../domain/types';
import { useAction, useQuery } from '../hooks/useAsync';
import { useSession } from '../state/session';

export default function MapScreen() {
  const { api, me, setMe } = useSession();
  const pins = useQuery(useCallback(() => api.listPins({}), [api]));
  const action = useAction();
  const [selected, setSelected] = useState<PublicPin>();
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState('');
  if (!me) return null;

  const close = () => { setSelected(undefined); void pins.reload(); };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={{ flex: 1 }}>
        <UserMap me={me} pins={pins.data ?? []} onSelect={(p) => { setSelected(p); setNotice(''); }} />
      </View>
      <ScrollView style={{ maxHeight: '55%', flexGrow: 0 }} contentContainerStyle={styles.content}>
        <ErrorNotice error={pins.error} onRetry={pins.reload} />
        <ErrorNotice error={action.error} />
        {notice ? <Text style={styles.muted}>{notice}</Text> : null}

        {me.idStatus === 'pending' ? (
          <View style={styles.card}>
            <Text style={styles.label}>I-verify ang ID para makapag-chat</Text>
            <Text style={styles.muted}>Demo lang ito. Walang ID na kinukuha o iniimbak.</Text>
            <Button title="I-simulate ang verification" disabled={action.busy}
              onPress={() => action.run(async () => setMe(await api.verifyId({})))} />
          </View>
        ) : (
          <View style={styles.row}>
            <Switch value={me.visible} disabled={action.busy}
              onValueChange={(v) => { void action.run(async () => setMe(await api.setVisibility({ visible: v }))); }} />
            <Text>{me.visible ? 'Nakikita ka sa mapa' : 'Nakatago ka'}</Text>
          </View>
        )}

        {selected ? (
          <View style={styles.card}>
            <Text style={styles.label}>
              {selected.avatar} {selected.displayName}{selected.accountType === 'business' ? ' (Business)' : ''}
            </Text>
            <Text style={styles.muted}>
              {selected.role === 'listen' ? 'Handang makinig' : 'Gustong maglabas'} · {selected.topic} · {selected.areaLabel}
            </Text>
            {selected.address ? <Text>{selected.address}</Text> : null}
            <Button title="Magpadala ng chat request" disabled={action.busy}
              onPress={() => action.run(async () => {
                await api.sendRequest({ id: selected.id });
                setNotice('Naipadala at tinanggap (demo). Buksan ang Inbox.');
              })} />
            <View style={styles.row}>
              <Button title="I-block" tone="ghost" disabled={action.busy}
                onPress={() => action.run(async () => { await api.block({ id: selected.id }); close(); })} />
              <Button title="I-report: pambabastos" tone="ghost" disabled={action.busy}
                onPress={() => action.run(async () => {
                  await api.report({ id: selected.id, reason: 'pambabastos' });
                  setNotice('Natanggap ang report.');
                })} />
              <Button title="Isara" tone="ghost" onPress={() => setSelected(undefined)} />
            </View>
          </View>
        ) : null}

        <Button title="Inbox" onPress={() => router.push('/inbox')} />
        <Button title="Kailangan ng agarang tulong?" tone="ghost" onPress={() => setHelp((v) => !v)} />
        {help ? <CrisisCard /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
