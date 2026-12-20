import { Pressable, View } from 'react-native';
import { useApp } from '../context/AppContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { BUDGET } from '../services/validation.js';
import { BUDGET_STYLE } from '../constants/categories.js';
import { money } from '../utils/currency.js';
import { formatDate } from '../utils/date.js';
import { Icon, Txt } from './ui.js';

export const transactionTitle = item => item.type === BUDGET ? item.title : item.category_name;

export function CategoryBadge({ icon, color, size = 43 }) {
  const theme = useTheme();
  return <View style={{ width: size, height: size, borderRadius: 14, alignItems: 'center',
    justifyContent: 'center', borderWidth: 1, borderColor: theme.dark ? color + 'B0' : color + '38',
    backgroundColor: color + (theme.dark ? '63' : '18') }}>
    <Icon name={icon} size={20} color={theme.dark ? theme.text : color} />
  </View>;
}

export default function TransactionItem({ item, onPress, last, menu = false }) {
  const { preferences } = useApp();
  const theme = useTheme();
  const budget = item.type === BUDGET;
  const title = transactionTitle(item);
  const amount = (budget ? '+' : '−') + money(item.amount);
  const date = formatDate(item.transaction_date, preferences.dateFormat);
  return <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + amount + ', ' + date}
    accessibilityHint={menu ? 'Opens transaction actions' : 'Opens the transaction editor'}
    onPress={onPress} style={({ pressed }) => ({ minHeight: 69, paddingVertical: 9, flexDirection: 'row',
      alignItems: 'center', gap: 10, borderBottomWidth: last ? 0 : 1, borderColor: theme.line,
      opacity: pressed ? 0.7 : 1 })}>
    <CategoryBadge icon={budget ? 'arrow-down-outline' : item.icon} color={budget ? BUDGET_STYLE.color : item.color} />
    <View style={{ flex: 1 }}>
      <Txt numberOfLines={1} style={{ fontWeight: '800' }}>{title}</Txt>
      <Txt muted numberOfLines={1} style={{ marginTop: 4, fontSize: 12 }}>
        {date} · {budget ? 'Budget' : 'Expense'}
      </Txt>
    </View>
    <Txt adjustsFontSizeToFit numberOfLines={1} style={{ maxWidth: '41%', fontWeight: '800',
      color: budget ? theme.positive : theme.danger, fontVariant: ['tabular-nums'] }}>{amount}</Txt>
    {menu && <Icon name="ellipsis-horizontal" color={theme.muted} size={16} />}
  </Pressable>;
}
