import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import BudgetCard from '../../src/components/BudgetCard.js';
import MonthSelector from '../../src/components/MonthSelector.js';
import { CategoryBadge } from '../../src/components/TransactionItem.js';
import DayGroupCard, { groupTransactionsByDay } from '../../src/components/DayGroupCard.js';
import { Button, Card, DataGate, Empty, Heading, Icon, IconButton, Screen, SectionTitle, Txt } from '../../src/components/ui.js';
import { useTheme } from '../../src/context/ThemeContext.js';
import { BUDGET, EXPENSE } from '../../src/services/validation.js';
import { money } from '../../src/utils/currency.js';

const openAdd = (type, initial = false) => router.navigate({
  pathname: '/transaction/add', params: { type, initial: initial ? 'true' : 'false' }
});

export default function Dashboard() {
  const theme = useTheme();
  return <Screen>
    <Heading title="Monthmark" icon="wallet-outline" action={<IconButton icon="settings-outline" label="Open settings" filled
      onPress={() => router.navigate('/settings')} />} />
    <MonthSelector />
    <DataGate>{({ summary, transactions, breakdown }) => {
      const hasBudget = summary.totalBudget > 0;
      const top = breakdown[0];
      const recent = transactions.slice(0, 5);
      return <>
        <BudgetCard summary={summary} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Add expense" icon="remove-circle-outline" onPress={() => openAdd(EXPENSE)} style={{ flex: 1 }} />
          <Button label={hasBudget ? 'Add budget' : 'Set budget'} icon="add-circle-outline"
            tone="soft" onPress={() => openAdd(BUDGET, !hasBudget)} style={{ flex: 1 }} />
        </View>
        {!hasBudget && <Txt muted style={{ fontSize: 13, marginTop: -7 }}>
          Add an initial budget to track what’s left this month.
        </Txt>}
        <View style={{ gap: 3 }}>
          <SectionTitle title="Recent transactions" action="View all" onPress={() => router.navigate('/history')} />
          {recent.length ? <View style={{ gap: 5 }}>
            {groupTransactionsByDay(recent).map(group => <DayGroupCard key={group.date} group={group}
              onPress={item => router.navigate({ pathname: '/transaction/edit', params: { id: item.id } })} />)}
          </View> : <Empty icon="receipt-outline" title="Your ledger is empty"
            description="Budget additions and expenses will appear here as you record them." />}
        </View>
        {top && <Pressable accessibilityRole="button" accessibilityLabel={'Top spending category, ' + top.name + '. Open insights'}
          onPress={() => router.navigate('/analytics')} style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <CategoryBadge icon={top.icon} color={top.color} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt muted style={{ fontSize: 12 }}>Highest spending category</Txt>
              <Txt numberOfLines={1} style={{ fontWeight: '800' }}>{top.name}</Txt>
            </View>
            <Txt adjustsFontSizeToFit numberOfLines={1} style={{ color: theme.danger, fontWeight: '800', maxWidth: '35%' }}>{money(top.spent)}</Txt>
            <Icon name="chevron-forward" size={15} color={theme.muted} />
          </Card>
        </Pressable>}
      </>;
    }}</DataGate>
  </Screen>;
}
