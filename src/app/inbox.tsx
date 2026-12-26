import { router } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, ErrorNotice, styles } from '../components/ui';
import { useAction, useQuery } from '../hooks/useAsync';
import { useSession } from '../state/session';

export default function Inbox() {
  const { api } = useSession();
  const requests = useQuery(useCallback(() => api.listRequests({}), [api]));
  const action = useAction();
  const respond = (id: string, accept: boolean) =>
    action.run(async () => { await api.respond({ id, accept }); await requests.reload(); });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ErrorNotice error={requests.error} onRetry={requests.reload} />
      <ErrorNotice error={action.error} />
      {requests.data?.length === 0 ? <Text style={styles.muted}>Wala pang usapan. Pumili ng pin sa mapa.</Text> : null}
      {requests.data?.map((r) => (
        <View key={r.id} style={styles.card}>
          <Text style={styles.label}>{r.otherAvatar} {r.otherName}</Text>
          {r.status === 'accepted' ? (
            <Button title="Buksan ang usapan" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: r.id } })} />
          ) : r.incoming ? (
            <View style={styles.row}>
              <Button title="Tanggapin" disabled={action.busy} onPress={() => respond(r.id, true)} />
              <Button title="Tanggihan" tone="ghost" disabled={action.busy} onPress={() => respond(r.id, false)} />
            </View>
          ) : (
            <Text style={styles.muted}>Naghihintay ng sagot</Text>
          )}
        </View>
      ))}
    </ScrollView>
  );
}
