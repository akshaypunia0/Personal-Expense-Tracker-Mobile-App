import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../context/AppContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { monthLabel, shiftMonth } from '../utils/date.js';
import { Button, Card, Icon, IconButton, Sheet, Txt } from './ui.js';

export default function MonthSelector() {
  const { month, setMonth, currentMonthKey, latestMonth } = useApp();
  const theme = useTheme();
  const [year, setYear] = useState(null);
  const latestYear = Number(latestMonth.slice(0, 4));

  function choose(value) {
    setMonth(value);
    setYear(null);
  }

  return <>
    <Card radius={18} style={{ flexDirection: 'row', alignItems: 'center', padding: 3 }}>
      <IconButton icon="chevron-back" label="Previous month" disabled={month <= '1900-01'}
        onPress={() => setMonth(previous => previous <= '1900-01' ? previous : shiftMonth(previous, -1))} />
      <Pressable accessibilityRole="button" accessibilityLabel={'Select month, ' + monthLabel(month)}
        onPress={() => setYear(Number(month.slice(0, 4)))} style={({ pressed }) => ({
          minHeight: 46, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          borderRadius: 14, backgroundColor: pressed ? theme.selection : 'transparent', paddingHorizontal: 3
        })}>
        <Icon name="calendar-outline" size={16} color={theme.accent} />
        <Txt style={{ fontWeight: '800', flexShrink: 1 }}>{monthLabel(month)}</Txt>
        <Icon name="chevron-down" size={13} color={theme.muted} />
      </Pressable>
      <IconButton icon="chevron-forward" label="Next month" disabled={month >= latestMonth}
        onPress={() => setMonth(previous => previous >= latestMonth ? previous : shiftMonth(previous, 1))} />
    </Card>
    <Sheet title="Select month" visible={year !== null} close={() => setYear(null)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Previous year" disabled={year <= 1900}
          onPress={() => setYear(previous => Math.max(1900, previous - 1))} filled />
        <Txt style={{ fontSize: 22, fontWeight: '800' }}>{year}</Txt>
        <IconButton icon="chevron-forward" label="Next year" disabled={year >= latestYear}
          onPress={() => setYear(previous => Math.min(latestYear, previous + 1))} filled />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {year !== null && Array.from({ length: 12 }, (_, index) => {
          const value = year + '-' + String(index + 1).padStart(2, '0');
          return <Button key={value} label={monthLabel(value, true)} tone={value === month ? 'primary' : 'soft'}
            disabled={value > latestMonth} onPress={() => choose(value)}
            style={{ flexBasis: '29%', flexGrow: 1, minHeight: 48 }} />;
        })}
      </View>
      <Button label="Current month" icon="today-outline" tone="soft" onPress={() => choose(currentMonthKey)} />
    </Sheet>
  </>;
}
