import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, colors, CrisisCard, ErrorNotice, styles } from '../../components/ui';
import { needsCrisisHelp } from '../../domain/safety';
import { useAction, useQuery } from '../../hooks/useAsync';
import { useSession } from '../../state/session';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, me } = useSession();
  const messages = useQuery(useCallback(() => api.listMessages({ id }), [api, id]));
  const action = useAction();
  const [draft, setDraft] = useState('');
  const crisis = messages.data?.some((m) => needsCrisisHelp(m.body));

  const send = () => action.run(async () => {
    await api.sendMessage({ requestId: id, body: draft });
    setDraft('');
    await messages.reload();
  });

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.muted}>Paalala: hindi therapist ang mga kausap dito. Huwag magpadala ng pera o ID.</Text>
          <ErrorNotice error={messages.error} onRetry={messages.reload} />
          {messages.data?.map((m) => (
            <View key={m.id} style={[styles.card, {
              maxWidth: '82%', alignSelf: m.senderId === me?.id ? 'flex-end' : 'flex-start',
              backgroundColor: m.senderId === me?.id ? '#E8E9FB' : colors.card,
            }]}>
              <Text style={{ color: colors.text }}>{m.body}</Text>
            </View>
          ))}
          {crisis ? <CrisisCard /> : null}
        </ScrollView>
        <View style={styles.content}>
          <ErrorNotice error={action.error} />
          <TextInput style={styles.input} value={draft} onChangeText={setDraft} maxLength={1000}
            placeholder="Mag-type ng mensahe" multiline />
          <Button title="Ipadala" disabled={action.busy || !draft.trim()} onPress={send} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
