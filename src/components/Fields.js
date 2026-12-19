import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTheme } from '../context/ThemeContext.js';
import { Icon, Txt } from './ui.js';

export function Field({ label, children }) {
  return <View style={{ gap: 7 }}>
    <Txt style={{ fontSize: 13, fontWeight: '800' }}>{label}</Txt>
    {children}
  </View>;
}

export function Input({ label, style, onFocus, onBlur, ...props }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return <TextInput accessibilityLabel={label} placeholderTextColor={theme.muted}
    selectionColor={theme.accent} underlineColorAndroid="transparent" {...props}
    onFocus={event => { setFocused(true); onFocus?.(event); }}
    onBlur={event => { setFocused(false); onBlur?.(event); }}
    style={[{ color: theme.text, backgroundColor: focused ? theme.raised : theme.field,
      borderColor: focused ? theme.accent : theme.line, borderWidth: 1, borderRadius: 16,
      paddingHorizontal: 14, paddingVertical: 11, fontSize: 16, minHeight: 55 }, style]} />;
}

export function SelectField({ label, value, icon, onPress, indicator = 'chevron-down', placeholder, disabled }) {
  const theme = useTheme();
  return <Field label={label}>
    <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + (value || placeholder)}
      accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: pressed ? theme.selection : theme.field, borderColor: theme.line,
        borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, minHeight: 55,
        flexDirection: 'row', alignItems: 'center', gap: 10 })}>
      <View style={{ width: 35, height: 35, borderRadius: 11, alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.soft }}>
        <Icon name={icon} color={theme.accent} size={18} />
      </View>
      <Txt muted={!value} style={{ flex: 1, fontSize: 15, fontWeight: value ? '700' : '400' }}>{value || placeholder}</Txt>
      <Icon name={indicator} color={theme.muted} size={16} />
    </Pressable>
  </Field>;
}

export function ErrorMessage({ message }) {
  const theme = useTheme();
  if (!message) return null;
  return <View style={{ backgroundColor: theme.dangerSoft, borderColor: theme.danger + '44',
    borderWidth: 1, borderRadius: 15, padding: 12, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
    <Icon name="alert-circle-outline" size={19} color={theme.danger} />
    <Txt accessibilityLiveRegion="polite" style={{ color: theme.danger, flex: 1 }}>{message}</Txt>
  </View>;
}
