import CategoriesScreen from '../../src/components/CategoriesScreen.js';
import { returnToLedger } from '../../src/components/TransactionForm.js';

export default function ManageCategories() {
  return <CategoriesScreen onBack={returnToLedger} />;
}
