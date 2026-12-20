import { useRef, useState } from 'react';
import { Pressable, ToastAndroid, View } from 'react-native';
import Constants from 'expo-constants';
import { Button, Card, ConfirmSheet, Heading, Icon, Screen, SectionTitle, Segments, Sheet, Txt } from '../../src/components/ui.js';
import { SelectField, ErrorMessage } from '../../src/components/Fields.js';
import { PREFERENCES } from '../../src/constants/preferences.js';
import { useApp } from '../../src/context/AppContext.js';
import { useTheme } from '../../src/context/ThemeContext.js';
import { database } from '../../src/database/database.js';
import { exportBackup, exportCsv, MAX_BACKUP_BYTES, restoreBackup } from '../../src/services/backup.js';
import { pickBackup, saveExport } from '../../src/services/backupFiles.js';

function DataAction({ icon, label, description, onPress, disabled, first }) {
  const theme = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress}
    disabled={disabled} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 11,
      minHeight: 69, paddingVertical: 8, borderColor: theme.line, borderTopWidth: first ? 0 : 1,
      opacity: disabled || pressed ? 0.65 : 1 })}>
    <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: theme.soft,
      alignItems: 'center', justifyContent: 'center', borderColor: theme.line, borderWidth: 1 }}>
      <Icon name={icon} size={20} color={theme.accent} />
    </View>
    <View style={{ flex: 1, gap: 3 }}>
      <Txt style={{ fontWeight: '800' }}>{label}</Txt>
      <Txt muted style={{ fontSize: 12, lineHeight: 17 }}>{description}</Txt>
    </View>
    <Icon name="chevron-forward" size={16} color={theme.muted} />
  </Pressable>;
}

export default function Settings() {
  const { preferences, updatePreference, mutate } = useApp();
  const theme = useTheme();
  const [dateSheet, setDateSheet] = useState(false);
  const [pendingBackup, setPendingBackup] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);

  async function run(action) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.message.startsWith('This ') ? failure.message
        : 'Couldn’t complete the operation. Check your local storage and try again.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function exportFile(csv) {
    run(async () => {
      const contents = await database(csv ? exportCsv : exportBackup);
      if (!csv && new Blob([contents]).size > MAX_BACKUP_BYTES) throw new Error('This backup exceeds 32 MB.');
      if (await saveExport(csv ? 'text/csv' : 'application/json', contents)) {
        ToastAndroid.show(csv ? 'CSV saved' : 'Backup saved', ToastAndroid.SHORT);
      }
    });
  }

  function closeRestore() {
    setPendingBackup(null);
    setError('');
  }

  const count = pendingBackup?.transactions.length;
  return <Screen>
    <Heading title="Settings" icon="settings-outline" />
    <View style={{ gap: 5 }}>
      <SectionTitle title="Preferences" />
      <Card style={{ gap: 13 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <Txt style={{ fontWeight: '800' }}>Currency</Txt>
          <Txt muted>Indian rupee (₹ INR)</Txt>
        </View>
        <View style={{ height: 1, backgroundColor: theme.line }} />
        <View style={{ gap: 5 }}>
          <Txt style={{ fontWeight: '800' }}>Appearance</Txt>
          <Segments value={preferences.theme} options={Object.entries(PREFERENCES.theme)} disabled={busy}
            onChange={value => { if (value !== preferences.theme) run(() => updatePreference('theme', value)); }} />
        </View>
        <SelectField label="Date format" value={PREFERENCES.dateFormat[preferences.dateFormat]}
          icon="calendar-outline" disabled={busy} onPress={() => setDateSheet(true)} />
      </Card>
    </View>
    <View style={{ gap: 5 }}>
      <SectionTitle title="Data management" />
      <Card style={{ paddingVertical: 3 }}>
        <DataAction icon="download-outline" first label="Export backup" description="Save all transactions and categories as JSON"
          onPress={() => exportFile(false)} disabled={busy} />
        <DataAction icon="document-text-outline" label="Export transactions as CSV" description="Save a spreadsheet-ready file"
          onPress={() => exportFile(true)} disabled={busy} />
        <DataAction icon="refresh-outline" label="Restore backup" description="Choose a Monthmark JSON backup"
          onPress={() => run(async () => setPendingBackup(await pickBackup()))} disabled={busy} />
      </Card>
      {!pendingBackup && <ErrorMessage message={error} />}
      <Txt muted style={{ fontSize: 13, paddingHorizontal: 2, marginTop: 3, lineHeight: 19 }}>
        Uninstalling Monthmark can erase its local database. Keep a backup in a folder outside the app.
      </Txt>
    </View>
    <View style={{ gap: 5 }}>
      <SectionTitle title="About" />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
        <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: theme.hero[1],
          alignItems: 'center', justifyContent: 'center', borderColor: theme.heroEdge, borderWidth: 1 }}>
          <Icon name="wallet-outline" color={theme.heroAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '800' }}>Monthmark</Txt>
          <Txt muted style={{ fontSize: 12, marginTop: 3 }}>Your personal, offline expense tracker</Txt>
        </View>
        <Txt muted style={{ fontSize: 12 }}>v{Constants.expoConfig?.version}</Txt>
      </Card>
    </View>
    <Sheet title="Date format" visible={dateSheet} close={() => setDateSheet(false)}>
      {Object.entries(PREFERENCES.dateFormat).map(([key, label]) => <Button key={key} label={label}
        tone={key === preferences.dateFormat ? 'primary' : 'soft'} onPress={() => {
          setDateSheet(false);
          if (key !== preferences.dateFormat) run(() => updatePreference('dateFormat', key));
        }} />)}
    </Sheet>
    {pendingBackup && <ConfirmSheet title="Replace your ledger?" visible close={closeRestore} busy={busy} error={error}
      description={'This backup contains ' + count + (count === 1 ? ' transaction.' : ' transactions.') +
        ' Restoring it replaces all current transactions and categories.'}
      confirmLabel="Restore backup" onConfirm={() => run(async () => {
        await mutate(db => restoreBackup(db, pendingBackup));
        ToastAndroid.show('Backup restored', ToastAndroid.SHORT);
        closeRestore();
      })} />}
  </Screen>;
}
