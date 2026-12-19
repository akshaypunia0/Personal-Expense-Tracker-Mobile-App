import { useEffect } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext.js';
import { spendingState } from '../services/analytics.js';
import { money, percent } from '../utils/currency.js';
import { Icon, SurfaceGradient, Txt, serif } from './ui.js';

export function Total({ label, amount, hero = false, danger = false }) {
  const theme = useTheme();
  return <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
    <Txt style={{ color: hero ? theme.heroMuted : theme.muted, fontSize: 12, fontWeight: '700' }}>{label}</Txt>
    <Txt adjustsFontSizeToFit numberOfLines={1} style={{ fontSize: 21, fontWeight: '800',
      color: hero ? theme.heroText : danger ? theme.danger : theme.text, fontVariant: ['tabular-nums'] }}>
      {money(amount)}
    </Txt>
  </View>;
}

const statuses = {
  normal: ['checkmark-circle-outline', 'Within budget'],
  near: ['alert-circle-outline', 'Approaching your limit'],
  exhausted: ['alert-circle-outline', 'Budget exhausted'],
  over: ['warning-outline', 'Over budget'],
  empty: ['wallet-outline', 'Set your monthly budget']
};

export default function BudgetCard({ summary }) {
  const theme = useTheme();
  const { totalBudget, totalExpenses, remainingBalance, utilization } = summary;
  const state = spendingState(summary);
  const [icon, label] = statuses[state];
  const tint = state === 'over' ? '#FFC0B6' : ['near', 'exhausted'].includes(state) ? '#FFE09F' : theme.heroAccent;
  const ratio = Math.min(utilization ?? (totalExpenses ? 100 : 0), 100);
  const progress = useSharedValue(ratio);
  useEffect(() => {
    progress.value = withTiming(ratio, { duration: 350 });
  }, [ratio, progress]);
  const range = useAnimatedStyle(() => ({ width: progress.value + '%' }));

  return <View style={[styles.shadow, { backgroundColor: theme.hero[2],
    boxShadow: theme.dark ? '0 9px 22px #00000058' : '0 10px 22px #18392C38' }]}>
    <View style={[styles.card, { borderColor: theme.heroEdge }]}>
      <SurfaceGradient colors={theme.hero} radius={styles.card.borderRadius - styles.card.borderWidth}
        locations={[0, 0.47, 1]} start={{ x: 0.06, y: 0 }} end={{ x: 0.88, y: 1 }} />
      <View pointerEvents="none" style={styles.reflection}>
        <LinearGradient colors={[theme.heroText + '24', theme.heroText + '09', theme.heroText + '00']}
          style={StyleSheet.absoluteFill} />
      </View>
      {[154, 186, 218, 250].map(size => <View key={size} pointerEvents="none" style={[styles.ring, {
        width: size, height: size, borderRadius: size / 2, right: 46 - size / 2, top: 41 - size / 2,
        borderColor: theme.heroText + '36'
      }]} />)}
      <View style={styles.top}>
        <View style={[styles.wallet, { backgroundColor: theme.heroText + '20', borderColor: theme.heroText + '44' }]}>
          <Icon name="wallet-outline" color={theme.heroAccent} size={19} />
        </View>
        <Txt style={{ color: theme.heroMuted, fontSize: 13, fontWeight: '800', flex: 1 }}>Remaining balance</Txt>
        <Txt style={[styles.currency, { color: theme.heroText, backgroundColor: theme.hero[2] + '80',
          borderColor: theme.heroText + '3D' }]}>INR</Txt>
      </View>
      <Txt adjustsFontSizeToFit numberOfLines={1} style={[serif, styles.balance,
        { color: state === 'over' ? tint : theme.heroText }]}>{money(remainingBalance)}</Txt>
      <View style={[styles.totals, { borderColor: theme.heroText + '26', backgroundColor: theme.hero[2] + '65' }]}>
        <Total label="Total budget" amount={totalBudget} hero />
        <View style={{ width: 1, backgroundColor: theme.heroText + '3B' }} />
        <Total label="Total spent" amount={totalExpenses} hero />
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="Budget utilization"
        accessibilityValue={{ text: utilization === null ? 'Budget not set' : percent(utilization) }}
        style={[styles.track, { backgroundColor: theme.heroText + '34' }]}>
        <Animated.View style={[styles.fill, { backgroundColor: tint }, range]}>
          <LinearGradient colors={['#FFFFFF70', '#FFFFFF00']} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </View>
      <View style={styles.status}>
        <View style={styles.statusLabel}>
          <Icon name={icon} size={15} color={tint} />
          <Txt style={{ color: tint, fontSize: 12, fontWeight: '800', flexShrink: 1 }}>{label}</Txt>
        </View>
        {utilization !== null && <Txt style={{ color: theme.heroMuted, fontSize: 12, fontWeight: '800' }}>
          {percent(utilization)} used
        </Txt>}
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  shadow: { borderRadius: 28 },
  card: { borderRadius: 28, padding: 20, borderWidth: 1, overflow: 'hidden' },
  balance: { fontSize: 38, letterSpacing: -0.8, marginTop: 8, marginBottom: 13, fontVariant: ['tabular-nums'] },
  reflection: { position: 'absolute', right: -25, top: -70, width: 256, height: 232,
    borderRadius: 120, overflow: 'hidden', transform: [{ rotate: '-26deg' }] },
  ring: { position: 'absolute', borderWidth: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wallet: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  currency: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, borderWidth: 1,
    borderRadius: 11, paddingHorizontal: 9, paddingVertical: 4 },
  totals: { flexDirection: 'row', gap: 14, paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 15, borderWidth: 1 },
  track: { marginTop: 16, marginBottom: 9, height: 8, borderRadius: 6, overflow: 'hidden' },
  fill: { borderRadius: 6, height: '100%', overflow: 'hidden' },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statusLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }
});
