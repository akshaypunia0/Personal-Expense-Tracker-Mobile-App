import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { database } from '../../src/database/database.js';
import { readTransaction } from '../../src/repositories/ledger.js';
import { validId } from '../../src/services/validation.js';
import TransactionForm, { returnToLedger } from '../../src/components/TransactionForm.js';
import { Empty, Screen } from '../../src/components/ui.js';
import { useTheme } from '../../src/context/ThemeContext.js';

export default function EditTransaction() {
  const { id: rawId } = useLocalSearchParams();
  const id = Number(rawId);
  const [item, setItem] = useState(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const theme = useTheme();

  useEffect(() => {
    let active = true;
    setItem(undefined);
    setFailed(false);
    if (!validId(id)) {
      setItem(null);
      return;
    }
    database(db => readTransaction(db, id))
      .then(result => { if (active) setItem(result); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, attempt]);

  if (item) return <TransactionForm key={item.id} item={item} initialType={item.type} />;
  return <Screen bottom>
    {failed ? <Empty icon="alert-circle-outline" title="Couldn’t load transaction" description="The local ledger is unavailable."
      action="Try again" onPress={() => setAttempt(previous => previous + 1)} />
      : item === null ? <Empty icon="receipt-outline" title="Transaction unavailable" description="This transaction may have been removed."
        action="Go back" onPress={returnToLedger} />
        : <ActivityIndicator color={theme.accent} accessibilityLabel="Loading transaction" style={{ padding: 25 }} />}
  </Screen>;
}
