import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext.js';
import { useTheme } from '../context/ThemeContext.js';

export const serif = { fontFamily: 'serif', fontWeight: '400', letterSpacing: -1.25 };

export function Icon({ name, size = 22, color }) {
  const theme = useTheme();
  return <Ionicons importantForAccessibility="no" name={name} size={size} color={color ?? theme.text} />;
}

export function Txt({ children, style, muted, ...props }) {
  const theme = useTheme();
  return <Text {...props} style={[{ color: muted ? theme.muted : theme.text, fontSize: 15 }, style]}>{children}</Text>;
}

export function SurfaceGradient({ colors, radius, start, end, locations }) {
  return <LinearGradient pointerEvents="none" colors={colors} start={start} end={end} locations={locations}
    style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />;
}

export function Card({ children, style, radius = 24 }) {
  const theme = useTheme();
  return <View style={[styles.card, { borderRadius: radius, backgroundColor: theme.surface, borderColor: theme.line,
    boxShadow: theme.dark ? '0 3px 9px #00000030' : '0 3px 12px #223D2B12' }, style]}>
    <SurfaceGradient colors={theme.panel} radius={radius - styles.card.borderWidth}
      start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} />
    {children}
  </View>;
}

export function IconButton({ icon, label, onPress, disabled, filled, color }) {
  const theme = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.iconButton, {
      opacity: disabled ? 0.42 : 1, borderColor: filled ? theme.line : 'transparent',
      backgroundColor: pressed ? theme.selection : filled ? theme.raised : 'transparent'
    }]}>
    <Icon name={icon} size={21} color={color} />
  </Pressable>;
}

export function Button({ label, icon, onPress, tone = 'primary', disabled, busy, style }) {
  const theme = useTheme();
  const primary = tone === 'primary';
  const danger = tone === 'danger';
  const color = primary ? theme.accentText : danger ? theme.danger : theme.text;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
    disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.button, {
      backgroundColor: primary ? theme.accent : danger ? theme.dangerSoft : theme.raised,
      borderColor: primary ? theme.accent : danger ? theme.danger + '55' : theme.line,
      opacity: disabled ? 0.43 : pressed ? 0.78 : 1
    }, style]}>
    {primary && <SurfaceGradient colors={theme.primary} radius={styles.button.borderRadius - styles.button.borderWidth} />}
    {busy ? <ActivityIndicator color={color} size="small" /> : icon && <Icon name={icon} color={color} size={19} />}
    <Txt style={{ color, fontWeight: '800', flexShrink: 1, textAlign: 'center' }}>{label}</Txt>
  </Pressable>;
}

export function Segments({ value, options, onChange, disabled }) {
  const theme = useTheme();
  return <View style={[styles.segments, { backgroundColor: theme.field, borderColor: theme.line }]}>
    {options.map(([key, label]) => {
      const selected = key === value;
      return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected, disabled: !!disabled }}
        disabled={disabled} onPress={() => onChange(key)} style={({ pressed }) => [styles.segment, {
          backgroundColor: selected || pressed ? theme.selection : 'transparent',
          borderColor: selected ? theme.line : 'transparent'
        }]}>
        <Txt style={{ fontSize: 13, textAlign: 'center', color: selected ? theme.accent : theme.muted,
          fontWeight: selected ? '800' : '600' }}>{label}</Txt>
      </Pressable>;
    })}
  </View>;
}

export function Screen({ children, scroll = true, bottom = false }) {
  const theme = useTheme();
  const edges = bottom ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'left'];
  const content = scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
    style={{ flex: 1 }} contentContainerStyle={styles.content}>{children}</ScrollView>
    : <View style={styles.frame}>{children}</View>;
  return <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: theme.bg }}>
    <LinearGradient colors={[theme.ambient, theme.bg]} pointerEvents="none" style={styles.screenGlow} />
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={0} style={{ flex: 1 }}>
      {content}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function Heading({ title, action, icon, onBack, disabled }) {
  const theme = useTheme();
  return <View style={styles.heading}>
    {onBack && <IconButton icon="arrow-back" label="Go back" filled disabled={disabled} onPress={onBack} />}
    {icon && <View style={[styles.headingIcon, { borderColor: theme.edge, backgroundColor: theme.soft }]}>
      <Icon name={icon} size={20} color={theme.accent} />
    </View>}
    <Txt accessibilityRole="header" style={[serif, styles.pageTitle]}>{title}</Txt>
    {action}
  </View>;
}

export function SectionTitle({ title, action, onPress }) {
  const theme = useTheme();
  return <View style={styles.sectionTitle}>
    <Txt accessibilityRole="header" style={{ fontSize: 20, letterSpacing: -0.35, fontWeight: '800', flex: 1 }}>{title}</Txt>
    {action && <Pressable hitSlop={3} accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.sectionAction, { backgroundColor: pressed ? theme.selection : theme.soft }]}>
      <Txt style={{ color: theme.accent, fontWeight: '800', fontSize: 12 }}>{action}</Txt>
      <Icon name="arrow-forward" size={14} color={theme.accent} />
    </Pressable>}
  </View>;
}

export function Empty({ icon, title, description, action, onPress }) {
  const theme = useTheme();
  return <Card style={styles.empty}>
    <View style={[styles.emptyIcon, { backgroundColor: theme.soft, borderColor: theme.line }]}>
      <Icon name={icon} color={theme.accent} size={25} />
    </View>
    <Txt style={{ fontSize: 18, fontWeight: '800', textAlign: 'center' }}>{title}</Txt>
    <Txt muted style={{ textAlign: 'center', lineHeight: 21 }}>{description}</Txt>
    {action && <Button label={action} tone="soft" onPress={onPress} style={{ marginTop: 5 }} />}
  </Card>;
}

export function DataGate({ children }) {
  const { data, failed, reload } = useApp();
  const theme = useTheme();
  if (failed) return <Empty icon="alert-circle-outline" title="Couldn’t load your month"
    description="Your local ledger is unavailable right now." action="Try again" onPress={reload} />;
  if (!data) return <ActivityIndicator accessibilityLabel="Loading monthly data" color={theme.accent} style={{ padding: 32 }} />;
  return children(data);
}

export function Sheet({ title, visible, close, children, busy = false }) {
  const theme = useTheme();
  if (!visible) return null;
  return <Modal transparent visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
    <View style={[styles.overlay, { backgroundColor: theme.overlay }]}>
      <Pressable accessible={false} disabled={busy} onPress={close} style={{ flex: 1 }} />
      <SafeAreaView accessibilityViewIsModal edges={['bottom', 'left', 'right']}
        style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.edge }]}>
        <LinearGradient pointerEvents="none" colors={theme.panel} style={StyleSheet.absoluteFill} />
        <View style={[styles.grip, { backgroundColor: theme.line }]} />
        <View style={styles.sectionTitle}>
          <Txt accessibilityRole="header" style={[serif, styles.sheetTitle]}>{title}</Txt>
          <IconButton icon="close" label="Close dialog" disabled={busy} onPress={close} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 5, paddingBottom: 17, gap: 12 }}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  </Modal>;
}

export function ConfirmActions({ description, close, confirmLabel, onConfirm, busy, error }) {
  const theme = useTheme();
  return <>
    <Txt muted style={{ lineHeight: 21 }}>{description}</Txt>
    {error && <Txt accessibilityLiveRegion="polite" style={{ color: theme.danger }}>{error}</Txt>}
    <Button label={confirmLabel} tone="danger" busy={busy} onPress={onConfirm} />
    <Button label="Cancel" tone="soft" disabled={busy} onPress={close} />
  </>;
}

export function ConfirmSheet({ visible, title, close, busy, ...actions }) {
  return <Sheet title={title} visible={visible} close={() => { if (!busy) close(); }} busy={busy}>
    <ConfirmActions {...actions} close={close} busy={busy} />
  </Sheet>;
}

const styles = StyleSheet.create({
  frame: { flex: 1, paddingHorizontal: 20 },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24, gap: 12 },
  screenGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 290 },
  heading: { flexDirection: 'row', alignItems: 'center', minHeight: 46, gap: 10 },
  headingIcon: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1 },
  pageTitle: { fontSize: 25, letterSpacing: -0.55, flex: 1 },
  card: { borderWidth: 1, padding: 16 },
  iconButton: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, borderWidth: 1 },
  button: { minHeight: 53, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
    borderRadius: 17, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9 },
  segments: { flexDirection: 'row', gap: 4, borderRadius: 17, borderWidth: 1, padding: 4 },
  segment: { flex: 1, minHeight: 43, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 4 },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 43, gap: 10 },
  sectionAction: { minHeight: 44, paddingHorizontal: 11, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 5 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 23, paddingHorizontal: 20 },
  emptyIcon: { height: 51, width: 51, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '86%', paddingHorizontal: 20, paddingTop: 10, borderTopLeftRadius: 29, borderTopRightRadius: 29,
    borderWidth: 1, overflow: 'hidden' },
  sheetTitle: { fontSize: 22, letterSpacing: -0.4, flex: 1 },
  grip: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 6 }
});
