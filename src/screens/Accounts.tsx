import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { textStyles } from '../components/ui';
import { accountId, type Account, type PastAccount } from '../lib/account';
import { colors, radius, spacing, fonts } from '../theme';
import { useBrand } from '../lib/brand';

type Props = {
  accounts: Account[];
  past: PastAccount[];
  activeId: string | null;
  onBack: () => void;
  onAdd: () => void;
  onSelect: (id: string) => void;
  onLeave: (id: string) => void;
  onActivate: (id: string) => void;
  onForget: (id: string) => void;
};

/** Bouton court « Activer » (dégradé) ou « QR code » (gris) */
export function SmallBtn({ title, onPress, ghost, label }: { title: string; onPress: () => void; ghost?: boolean; label?: string }) {
  const brand = useBrand();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label || title} hitSlop={6} onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
      {ghost ? <View style={[styles.sbtn, { backgroundColor: colors.surfaceBorder }]}><Text style={styles.sbtnText}>{title}</Text></View>
        : <LinearGradient colors={brand.gradient as [string, string, ...string[]]} start={{ x: 0, y: 0.3 }} end={{ x: 1, y: 0.7 }} style={styles.sbtn}><Text style={styles.sbtnText}>{title}</Text></LinearGradient>}
    </Pressable>
  );
}

export default function Accounts({ accounts, past, activeId, onBack, onAdd, onSelect, onLeave, onActivate, onForget }: Props) {
  const brand = useBrand();
  const confirmLeave = (account: Account) => {
    Alert.alert(`Quitter le poste ${account.extension} ?`, 'Il ne sonnera plus ici.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: () => onLeave(accountId(account)) },
    ]);
  };
  const title = (a: Account) => a.name || `Poste ${a.extension}`;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Retour" hitSlop={12} onPress={onBack} style={styles.side}>
          <Text style={styles.back}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Comptes</Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={onAdd} style={[styles.side, styles.sideRight]}>
          <Text style={[styles.add, { color: brand.gradient[0] }]}>Ajouter</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.sec}>Connectés</Text>
        {accounts.length ? accounts.map((item, n) => {
          const id = accountId(item);
          const active = id === activeId;
          return (
            <View key={id}>
              {n ? <View style={styles.sep} /> : null}
              <View style={styles.row}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: active }}
                  accessibilityLabel={`${title(item)}, ${id}${active ? ', compte actif' : ''}`}
                  onPress={() => onSelect(id)} onLongPress={() => confirmLeave(item)}
                  style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}>
                  <View style={[styles.check, active && { backgroundColor: brand.primary, borderColor: brand.primary }]}>
                    {active ? <Text style={styles.checkMark}>✓</Text> : null}
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.name} numberOfLines={1}>{title(item)}</Text>
                    <Text style={styles.id} numberOfLines={1}>{id}</Text>
                  </View>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Quitter ${id}`} hitSlop={8} onPress={() => confirmLeave(item)}
                  style={({ pressed }) => [styles.delete, pressed && { opacity: 0.6 }]}>
                  <Text style={styles.deleteText}>Quitter</Text>
                </Pressable>
              </View>
            </View>
          );
        }) : <Text style={[textStyles.muted, styles.empty]}>Aucun</Text>}

        {past.length ? <Text style={[styles.sec, { marginTop: spacing.lg }]}>Déjà utilisés</Text> : null}
        {past.map((item, n) => {
          const id = accountId(item);
          return (
            <View key={id}>
              {n ? <View style={styles.sep} /> : null}
              <View style={styles.row}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${title(item)}, ${id}`} onPress={() => onActivate(id)} onLongPress={() => onForget(id)}
                  style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}>
                  <View style={styles.check} />
                  <View style={styles.rowText}>
                    <Text style={[styles.name, { color: colors.textMuted }]} numberOfLines={1}>{title(item)}</Text>
                    <Text style={styles.id} numberOfLines={1}>{id}</Text>
                  </View>
                </Pressable>
                {item.linked ? <SmallBtn title="Activer" label={`Activer ${id}`} onPress={() => onActivate(id)} />
                  : <SmallBtn title="QR code" label={`Scanner le QR code de ${id}`} ghost onPress={() => onActivate(id)} />}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.surfaceBorder,
  },
  side: { width: 80 },
  sideRight: { alignItems: 'flex-end' },
  back: { color: colors.text, fontSize: 34, lineHeight: 38 },
  title: { flex: 1, textAlign: 'center', color: colors.text, fontSize: 17, fontFamily: fonts.semibold },
  add: { color: colors.text, fontSize: 16, fontFamily: fonts.semibold },
  list: { paddingVertical: spacing.sm },
  sec: { color: colors.textMuted, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 4 },
  sbtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  sbtnText: { color: '#fff', fontSize: 13, fontFamily: fonts.semibold },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.surfaceBorder, marginLeft: 56 },
  empty: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.md },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingLeft: spacing.md },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  checkActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkMark: { color: colors.text, fontSize: 14, fontFamily: fonts.semibold },
  rowText: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontFamily: fonts.semibold },
  id: { color: colors.textMuted, fontSize: 14, marginTop: 2 },
  delete: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  deleteText: { color: colors.danger, fontSize: 14, fontFamily: fonts.medium },
});
