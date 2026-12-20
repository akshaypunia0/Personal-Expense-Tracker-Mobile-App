import { useRef, useState } from 'react';
import { FlatList, Pressable, ToastAndroid, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../src/context/AppContext.js';
import { useTheme } from '../../src/context/ThemeContext.js';
import MonthSelector from '../../src/components/MonthSelector.js';
import { CategoryBadge, transactionTitle } from '../../src/components/TransactionItem.js';
import DayGroupCard, { groupTransactionsByDay } from '../../src/components/DayGroupCard.js';
import { Button, Card, ConfirmActions, DataGate, Empty, Heading, Icon, IconButton, Screen, Segments, Sheet, Txt } from '../../src/components/ui.js';
import { deleteTransaction } from '../../src/repositories/ledger.js';
import { BUDGET, EXPENSE } from '../../src/services/validation.js';
import { formatDate } from '../../src/utils/date.js';
import { money } from '../../src/utils/currency.js';

const types = [['all', 'All'], [EXPENSE, 'Expenses'], [BUDGET, 'Budget additions']];
const all = { type: 'all', categoryId: null };

function HistoryList({ transactions, categories, filters, setFilters }) {
  const { mutate, preferences } = useApp();
  const theme = useTheme();
  const { type, categoryId } = filters;
  const [filterSheet, setFilterSheet] = useState(false);
  const [activeItem, setActiveItem] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);
  const selected = categories.find(category => category.id === categoryId);
  const visible = transactions.filter(item => (type === 'all' || type === item.type)
    && (!selected || item.category_id === selected.id));

  function closeItem() {
    setActiveItem(null);
    setDeleting(false);
    setError('');
  }

  async function remove() {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      await mutate(db => deleteTransaction(db, activeItem.id));
      ToastAndroid.show('Transaction deleted', ToastAndroid.SHORT);
      closeItem();
    } catch {
      setError('Couldn’t delete the transaction. Please try again.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  return <>
    <Segments value={type} options={types} onChange={value =>
      setFilters({ type: value, categoryId: value === EXPENSE ? categoryId : null })} />
    {type !== BUDGET && <View style={{ flexDirection: 'row' }}>
      <Button label={selected?.name || 'All categories'} icon="options-outline" tone="soft"
        onPress={() => setFilterSheet(true)} style={{ minHeight: 46, flexShrink: 1 }} />
    </View>}
    <FlatList key={type + ':' + (selected?.id ?? 'all')} style={{ flex: 1 }}
      data={groupTransactionsByDay(visible)} contentContainerStyle={{ gap: 5, paddingHorizontal: 1, paddingTop: 2, paddingBottom: 5 }}
      keyExtractor={item => item.date} showsVerticalScrollIndicator={false}
      renderItem={({ item: group }) => <DayGroupCard key={group.date} group={group} menu
        onPress={activeItem => setActiveItem(activeItem)} />}
      ListEmptyComponent={<Empty icon="time-outline" title="No transactions"
        description={transactions.length ? 'Try a different filter to see more transactions.' : 'Transactions you record this month will appear here.'}
        action={transactions.length ? 'Clear filters' : 'Add transaction'}
        onPress={transactions.length ? () => setFilters(all) : () => router.navigate('/transaction/add')} />} />
    <Sheet title="Filter by category" visible={filterSheet} close={() => setFilterSheet(false)}>
      <Button label="All categories" tone={selected ? 'soft' : 'primary'}
        onPress={() => { setFilters({ type, categoryId: null }); setFilterSheet(false); }} />
      {categories.map(category => <Pressable key={category.id} accessibilityRole="button"
        accessibilityState={{ selected: category.id === selected?.id }}
        onPress={() => { setFilters({ type: EXPENSE, categoryId: category.id }); setFilterSheet(false); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 7, minHeight: 50,
          borderRadius: 15, backgroundColor: pressed || category.id === selected?.id ? theme.selection : theme.field })}>
        <CategoryBadge icon={category.icon} color={category.color} size={36} />
        <Txt style={{ flex: 1, fontWeight: '700' }}>{category.name}</Txt>
        {category.id === selected?.id && <Icon name="checkmark-circle" color={theme.accent} />}
      </Pressable>)}
    </Sheet>
    {activeItem && <Sheet title={deleting ? 'Delete transaction?' : transactionTitle(activeItem)}
      visible busy={busy} close={() => { if (!busy) closeItem(); }}>
      {deleting ? <ConfirmActions description="This entry will be removed and its monthly balance will be recalculated."
        close={closeItem} confirmLabel="Delete transaction" busy={busy} error={error} onConfirm={remove} /> : <>
        <Card style={{ gap: 3 }}>
          <Txt style={{ fontWeight: '800', fontSize: 24, color: activeItem.type === BUDGET ? theme.positive : theme.danger }}>
            {activeItem.type === BUDGET ? '+' : '−'}{money(activeItem.amount)}
          </Txt>
          <Txt muted>{formatDate(activeItem.transaction_date, preferences.dateFormat)}</Txt>
          {!!activeItem.note && <Txt>{activeItem.note}</Txt>}
        </Card>
        <Button label="Edit transaction" icon="create-outline" onPress={() => {
          closeItem();
          router.navigate({ pathname: '/transaction/edit', params: { id: activeItem.id } });
        }} />
        <Button label="Delete transaction" icon="trash-outline" tone="danger" onPress={() => setDeleting(true)} />
      </>}
    </Sheet>}
  </>;
}

export default function History() {
  const [filters, setFilters] = useState(all);
  return <Screen scroll={false}>
    <View style={{ flex: 1, gap: 8, paddingTop: 10 }}>
      <Heading title="History" icon="time-outline" action={<IconButton icon="add" label="Add transaction" filled
        onPress={() => router.navigate('/transaction/add')} />} />
      <MonthSelector />
      <DataGate>{data => <HistoryList transactions={data.transactions} categories={data.categories}
        filters={filters} setFilters={setFilters} />}</DataGate>
    </View>
  </Screen>;
}
