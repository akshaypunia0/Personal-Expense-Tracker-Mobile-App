import { View } from 'react-native';
import { useApp } from '../context/AppContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { EXPENSE } from '../services/validation.js';
import { formatDate } from '../utils/date.js';
import { money } from '../utils/currency.js';
import { Card, Icon, Txt } from './ui.js';
import TransactionItem from './TransactionItem.js';

export function groupTransactionsByDay(items) {
  const groups = [];
  const index = new Map();
  for (const item of items) {
    const date = item.transaction_date;
    let group = index.get(date);
    if (!group) {
      group = { date, items: [], total: 0 };
      index.set(date, group);
      groups.push(group);
    }
    group.items.push(item);
    if (item.type === EXPENSE) group.total += item.amount;
  }
  return groups;
}

export default function DayGroupCard({ group, onPress, ...itemProps }) {
  const { preferences } = useApp();
  const theme = useTheme();
  return <Card style={{ paddingVertical: 2 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, paddingTop: 11, paddingBottom: 3 }}>
      <Icon name="calendar-outline" size={17} color={theme.accent} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '800' }}>{formatDate(group.date, preferences.dateFormat)}</Txt>
        <Txt muted style={{ fontSize: 12 }}>
          {group.items.length} transaction{group.items.length === 1 ? '' : 's'} on this day
        </Txt>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Txt muted style={{ fontSize: 11 }}>Day total</Txt>
        <Txt adjustsFontSizeToFit numberOfLines={1} style={{ fontWeight: '800',
          color: group.total > 0 ? theme.danger : theme.muted }}>
          {group.total > 0 ? '−' + money(group.total) : '—'}
        </Txt>
      </View>
    </View>
    {group.items.map((item, index) => <TransactionItem key={item.id} item={item}
      last={index === group.items.length - 1} {...itemProps}
      onPress={onPress ? () => onPress(item) : undefined} />)}
  </Card>;
}
