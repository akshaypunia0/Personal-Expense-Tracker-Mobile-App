import { useRef, useState } from 'react';
import { Keyboard, Pressable, ToastAndroid, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useNavigation } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { deleteTransaction, saveTransaction } from '../repositories/ledger.js';
import { BUDGET, EXPENSE, transactionFromForm } from '../services/validation.js';
import { decimalAmount } from '../utils/currency.js';
import { asDate, daysInMonth, formatDate, localDate } from '../utils/date.js';
import { Button, Card, ConfirmSheet, Heading, Icon, Screen, Segments, Sheet, Txt, serif } from './ui.js';
import { CategoryBadge } from './TransactionItem.js';
import { ErrorMessage, Field, Input, SelectField } from './Fields.js';

const types = [[EXPENSE, 'Expense'], [BUDGET, 'Add budget']];

export function returnToLedger() {
  Keyboard.dismiss();
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function TransactionForm({ item, initialType, initialBudget }) {
  const { categories, month, currentMonthKey, latestMonth, preferences, setMonth, mutate } = useApp();
  const theme = useTheme();
  const navigation = useNavigation();
  const [type, setType] = useState(item?.type ?? initialType);
  const [amount, setAmount] = useState(item ? decimalAmount(item.amount) : '');
  const [title, setTitle] = useState(item?.title ?? (initialBudget ? 'Initial budget' : ''));
  const [categoryId, setCategoryId] = useState(item?.category_id ?? null);
  const [date, setDate] = useState(item?.transaction_date ?? (month === currentMonthKey ? localDate() : month + '-01'));
  const [note, setNote] = useState(item?.note ?? '');
  const [categorySheet, setCategorySheet] = useState(false);
  const [deletePrompt, setDeletePrompt] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const category = categories?.find(row => row.id === categoryId);
  const editing = !!item;
  const expense = type === EXPENSE;

  function pickDate() {
    Keyboard.dismiss();
    const end = latestMonth + '-' + daysInMonth(latestMonth);
    DateTimePickerAndroid.open({
      value: asDate(date),
      mode: 'date',
      minimumDate: asDate('1900-01-01'),
      maximumDate: asDate(date > end ? date : end),
      onValueChange: (_event, selected) => setDate(localDate(selected)),
      onError: () => setError('Couldn’t open the date picker. Please try again.')
    });
  }

  async function finish(operation, message, newMonth) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      await mutate(operation);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      ToastAndroid.show(message, ToastAndroid.SHORT);
      if (!navigation.isFocused()) return;
      if (newMonth && newMonth <= latestMonth) setMonth(newMonth);
      returnToLedger();
    } catch (failure) {
      setError(failure.name === 'Error' && !failure.message.includes('Exception')
        ? failure.message : 'Couldn’t update the transaction. Please try again.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function save() {
    let row;
    try {
      row = transactionFromForm({ type, amount, title, categoryId, date, note });
    } catch (failure) {
      setError(failure.message);
      return;
    }
    const message = editing ? 'Changes saved' : expense ? 'Expense recorded' : 'Budget added';
    finish(db => saveTransaction(db, row, item?.id), message, date.slice(0, 7));
  }

  return <Screen bottom>
    <Heading onBack={returnToLedger} disabled={busy} title={editing ? 'Edit transaction' : 'New transaction'} />
    <Segments value={type} options={types} disabled={busy} onChange={value => {
      setType(value);
      setError('');
    }} />
    <Card style={{ gap: 5, paddingVertical: 13 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Txt muted style={{ fontWeight: '800', fontSize: 13 }}>Amount</Txt>
        <Txt style={{ color: theme.accent, backgroundColor: theme.soft, fontWeight: '800', fontSize: 11,
          letterSpacing: 0.7, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 }}>INR</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt style={[serif, { fontSize: 39, color: theme.accent }]}>₹</Txt>
        <Input label="Amount in rupees" placeholder="0.00" value={amount} onChangeText={setAmount}
          inputMode="decimal" editable={!busy}
          style={[serif, { flex: 1, fontSize: 39, paddingVertical: 0, paddingHorizontal: 8,
            borderWidth: 0, backgroundColor: 'transparent' }]} />
      </View>
    </Card>
    {expense ? <SelectField label="Category" value={category?.name} placeholder="Choose category"
      icon="pricetag-outline" disabled={busy} onPress={() => { Keyboard.dismiss(); setCategorySheet(true); }} />
      : <Field label="Budget title">
        <Input label="Budget title" placeholder="e.g. Extra money" value={title} onChangeText={setTitle}
          maxLength={72} editable={!busy} />
      </Field>}
    <SelectField label="Date" value={formatDate(date, preferences.dateFormat)} icon="calendar-outline"
      indicator="chevron-forward" disabled={busy} onPress={pickDate} />
    {expense && <Field label="Note (optional)">
      <Input label="Note (optional)" placeholder="What was this for?" value={note} onChangeText={setNote}
        maxLength={200} multiline editable={!busy} style={{ minHeight: 79, textAlignVertical: 'top' }} />
    </Field>}
    {!deletePrompt && <ErrorMessage message={error} />}
    <Button label={editing ? 'Save changes' : expense ? 'Save expense' : 'Save budget addition'}
      icon="checkmark" onPress={save} busy={busy && !deletePrompt} disabled={busy && deletePrompt} />
    {editing && <Button label="Delete transaction" icon="trash-outline" tone="danger"
      disabled={busy} onPress={() => { Keyboard.dismiss(); setError(''); setDeletePrompt(true); }} />}
    <ConfirmSheet title="Delete transaction?" visible={deletePrompt} close={() => { setDeletePrompt(false); setError(''); }}
      description="This entry will be removed from the ledger and its monthly balance will be recalculated."
      confirmLabel="Delete transaction" error={error} busy={busy}
      onConfirm={() => finish(db => deleteTransaction(db, item.id), 'Transaction deleted')} />
    <Sheet title="Expense category" visible={categorySheet} close={() => setCategorySheet(false)}>
      {categories?.map(row => {
        const selected = row.id === categoryId;
        return <Pressable key={row.id} accessibilityRole="button" accessibilityState={{ selected }}
          onPress={() => { setCategoryId(row.id); setCategorySheet(false); }}
          style={({ pressed }) => ({ flexDirection: 'row', minHeight: 50, padding: 7, gap: 10, alignItems: 'center',
            borderRadius: 16, backgroundColor: selected || pressed ? theme.selection : theme.field })}>
          <CategoryBadge color={row.color} icon={row.icon} size={38} />
          <Txt style={{ flex: 1, fontWeight: '700' }}>{row.name}</Txt>
          {selected && <Icon name="checkmark-circle" color={theme.accent} />}
        </Pressable>;
      })}
      {!categories && <Txt muted>Loading expense categories…</Txt>}
      {categories?.length === 0 && <Txt muted>Create a category to start recording expenses.</Txt>}
      <Button tone="soft" label="Manage categories" icon="pricetags-outline" onPress={() => {
        setCategorySheet(false);
        router.navigate('/transaction/categories');
      }} />
    </Sheet>
  </Screen>;
}
