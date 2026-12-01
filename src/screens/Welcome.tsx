import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, textStyles } from '../components/ui';
import Liquid from '../components/Liquid';
import { accountId, type PastAccount } from '../lib/account';
import { colors, radius, spacing, fonts } from '../theme';
import { SmallBtn } from './Accounts';

type Props = {
  onScan: () => void;
  error?: string | null;
  past?: PastAccount[];
  onActivate?: (id: string) => void;
  onForget?: (id: string) => void;
};

export default function Welcome({ onScan, error, past = [], onActivate, onForget }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <Liquid shape={0} place={past.length ? [0.72, 0.14, 0.16] : [0.62, 0.3, 0.3]} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.hero, past.length ? styles.heroTop : null]}>
          <Text style={[textStyles.title, styles.title]}>Callikoe</Text>
          {past.length ? null : <Text style={styles.subtitle}>Ton poste téléphonique sur ton mobile</Text>}
        </View>
        {past.length ? (
          <View style={styles.card}>
            <Text style={styles.sec}>Tes comptes</Text>
            {past.map((a, n) => {
              const id = accountId(a);
              return (
                <View key={id}>
                  {n ? <View style={styles.sep} /> : null}
                  <View style={styles.row}>
                    <Pressable style={styles.rowText} onPress={() => onActivate?.(id)} onLongPress={() => onForget?.(id)} accessibilityLabel={`${a.name || 'Poste ' + a.extension}, ${id}`}>
                      <Text style={styles.name} numberOfLines={1}>{a.name || `Poste ${a.extension}`}</Text>
                      <Text style={styles.id} numberOfLines={1}>{id}</Text>
                    </Pressable>
                    {a.linked ? <SmallBtn title="Activer" label={`Activer ${id}`} onPress={() => onActivate?.(id)} />
                      : <SmallBtn title="QR code" label={`Scanner le QR code de ${id}`} ghost onPress={() => onActivate?.(id)} />}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.bottom}>
        {error ? <Text style={[textStyles.error, styles.error]}>{error}</Text> : null}
        <Button title="Scanner un QR code" onPress={onScan} />
        {past.length ? null : (
          <Text style={[textStyles.muted, styles.hint]}>
            Le QR code est dans la console de ton PBX (fiche utilisateur › Application mobile) ou dans le mail de ton administrateur.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
  scroll: { flexGrow: 1 },
  hero: { flex: 1, alignItems: 'flex-start', justifyContent: 'flex-end', paddingBottom: spacing.xl },
  heroTop: { flex: 0, paddingTop: spacing.xl * 1.5 },
  title: { marginTop: spacing.lg, textAlign: 'left', fontSize: 56, lineHeight: 56, letterSpacing: -2.6 },
  subtitle: { color: colors.textMuted, fontSize: 17, marginTop: spacing.sm, textAlign: 'left', fontFamily: fonts.regular },
  card: { marginTop: spacing.xl, backgroundColor: colors.surface, borderRadius: radius.lg, paddingBottom: 4 },
  sec: { color: colors.textMuted, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 4 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.surfaceBorder, marginLeft: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12, paddingHorizontal: spacing.md },
  rowText: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: 15, fontFamily: fonts.semibold },
  id: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  bottom: { paddingBottom: spacing.lg, paddingTop: spacing.md },
  error: { marginBottom: spacing.md },
  hint: { textAlign: 'center', marginTop: spacing.md },
});
