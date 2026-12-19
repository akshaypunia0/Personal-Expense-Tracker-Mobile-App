import { useRef, useState } from 'react';
import { Keyboard, Pressable, ToastAndroid, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { CATEGORY_STYLES } from '../constants/categories.js';
import { deleteCategory, saveCategory } from '../repositories/ledger.js';
import { money } from '../utils/currency.js';
import { ErrorMessage, Field, Input } from './Fields.js';
import MonthSelector from './MonthSelector.js';
import { CategoryBadge } from './TransactionItem.js';
import { Button, Card, ConfirmActions, DataGate, Empty, Heading, Icon, Screen, Sheet, Txt } from './ui.js';

function CategoryEditor({ item, busy, save, error }) {
  const theme = useTheme();
  const [name, setName] = useState(item.name ?? '');
  const [appearance, setAppearance] = useState(item.color ? item : CATEGORY_STYLES[0]);

  return <>
    <Field label="Category name">
      <Input label="Category name" value={name} placeholder="e.g. Office commute" onChangeText={setName}
        autoCapitalize="sentences" maxLength={48} editable={!busy} />
    </Field>
    <Field label="Icon and colour">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CATEGORY_STYLES.map(style => {
          const selected = style.icon === appearance.icon;
          return <Pressable key={style.icon} accessibilityRole="button"
            accessibilityLabel={style.icon.replace('-outline', '').replaceAll('-', ' ') + ' icon'}
            accessibilityState={{ selected, disabled: busy }} disabled={busy} onPress={() => setAppearance(style)}
            style={{ borderColor: selected ? theme.accent : theme.line, borderWidth: 1,
              backgroundColor: selected ? theme.selection : theme.field, padding: 4, borderRadius: 15 }}>
            <CategoryBadge icon={style.icon} color={style.color} size={39} />
          </Pressable>;
        })}
      </View>
    </Field>
    <ErrorMessage message={error} />
    <Button label={item.id ? 'Save changes' : 'Create category'} icon="checkmark" busy={busy}
      onPress={() => save({ id: item.id, name, color: appearance.color, icon: appearance.icon })} />
  </>;
}

export default function CategoriesScreen({ onBack }) {
  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);
  const { mutate } = useApp();
  const theme = useTheme();

  function close() {
    if (working.current) return;
    Keyboard.dismiss();
    setPanel(null);
    setError('');
  }

  async function update(operation, message) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      await mutate(operation);
      Keyboard.dismiss();
      Haptics.selectionAsync().catch(() => {});
      ToastAndroid.show(message, ToastAndroid.SHORT);
      setPanel(null);
    } catch (failure) {
      setError(failure.message.includes('Exception') ? 'Couldn’t update the category. Please try again.' : failure.message);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const item = panel?.item;
  const sheetTitle = panel?.mode === 'delete' ? 'Delete category?'
    : panel?.mode === 'edit' ? item.id ? 'Edit category' : 'New category' : item?.name;

  return <Screen bottom={!!onBack}>
    <Heading title="Categories" icon={onBack ? undefined : 'pricetags-outline'} onBack={onBack} />
    <MonthSelector />
    <Button label="New category" icon="add" onPress={() => setPanel({ mode: 'edit', item: {} })} />
    <DataGate>{({ categories }) => categories.length ? <Card style={{ paddingVertical: 3 }}>
      {categories.map((row, index) => <Pressable key={row.id} accessibilityRole="button"
        accessibilityLabel={row.name + ', ' + money(row.spent) + ' spent this month'}
        accessibilityHint="Opens category actions" onPress={() => setPanel({ mode: 'menu', item: row })}
        style={({ pressed }) => ({ flexDirection: 'row', minHeight: 69, alignItems: 'center', gap: 11,
          paddingVertical: 9, borderColor: theme.line, borderTopWidth: index ? 1 : 0, opacity: pressed ? 0.7 : 1 })}>
        <CategoryBadge icon={row.icon} color={row.color} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontWeight: '800' }}>{row.name}</Txt>
          <Txt muted style={{ fontSize: 12 }}>{money(row.spent)} this month</Txt>
        </View>
        <Icon name="ellipsis-horizontal" color={theme.muted} size={19} />
      </Pressable>)}
    </Card> : <Empty icon="pricetags-outline" title="No categories yet"
      description="Create a category to label your expenses." />}</DataGate>
    {panel && <Sheet title={sheetTitle} visible close={close} busy={busy}>
      {panel.mode === 'menu' && <>
        <Button label="Edit category" icon="create-outline" onPress={() => setPanel({ mode: 'edit', item })} />
        <Button label="Delete category" icon="trash-outline" tone="danger" onPress={() => setPanel({ mode: 'delete', item })} />
      </>}
      {panel.mode === 'edit' && <CategoryEditor key={item.id ?? 'new'} item={item} busy={busy} error={error}
        save={record => update(db => saveCategory(db, record), item.id ? 'Category updated' : 'Category created')} />}
      {panel.mode === 'delete' && <ConfirmActions description={'“' + item.name + '” can be deleted once no expenses use it.'}
        confirmLabel="Delete category" close={close} busy={busy} error={error}
        onConfirm={() => update(db => deleteCategory(db, item.id), 'Category deleted')} />}
    </Sheet>}
  </Screen>;
}
