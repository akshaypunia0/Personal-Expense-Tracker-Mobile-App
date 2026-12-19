import { useLocalSearchParams } from 'expo-router';
import TransactionForm from '../../src/components/TransactionForm.js';
import { BUDGET, EXPENSE } from '../../src/services/validation.js';

export default function AddTransaction() {
  const { type, initial } = useLocalSearchParams();
  return <TransactionForm initialType={type === BUDGET ? BUDGET : EXPENSE} initialBudget={initial === 'true'} />;
}
