import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { database } from '../database/database.js';
import { readMonth, readPreferences, savePreference } from '../repositories/ledger.js';
import { DEFAULT_PREFERENCES } from '../constants/preferences.js';
import { currentMonth } from '../utils/date.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentMonthKey, setCurrentMonthKey] = useState(currentMonth);
  const [month, setMonth] = useState(currentMonth);
  const [storedPreferences, setPreferences] = useState(null);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [revision, setRevision] = useState(0);
  const [failure, setFailure] = useState(null);

  const reload = useCallback(() => {
    setFailure(null);
    setRevision(previous => previous + 1);
  }, []);

  useEffect(() => {
    function checkDate() {
      const next = currentMonth();
      if (next === currentMonthKey) return;
      setCurrentMonthKey(next);
      setMonth(previous => previous === currentMonthKey ? next : previous);
    }
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') checkDate();
    });
    const timer = setInterval(checkDate, 30_000);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, [currentMonthKey]);

  useEffect(() => {
    if (storedPreferences) return;
    let active = true;
    database(readPreferences).then(preferences => {
      if (!active) return;
      setPreferences(preferences);
      setPreferencesReady(true);
    }).catch(() => {
      // The ledger reports initialization failures and provides a retry.
      if (active) setPreferencesReady(true);
    });
    return () => { active = false; };
  }, [revision, storedPreferences]);

  useEffect(() => {
    let active = true;
    database(db => readMonth(db, month)).then(data => {
      if (!active) return;
      setSnapshot({ month, data });
      setFailure(null);

      const lastMonth = data.lastRecordedMonth && data.lastRecordedMonth > currentMonthKey
        ? data.lastRecordedMonth : currentMonthKey;
      if (month > lastMonth) setMonth(previous => previous === month ? lastMonth : previous);
    }).catch(() => {
      if (active) setFailure({ month });
    });
    return () => { active = false; };
  }, [month, revision, currentMonthKey]);

  const mutate = useCallback(async operation => {
    const result = await database(operation);
    reload();
    return result;
  }, [reload]);

  const updatePreference = useCallback(async (key, value) => {
    const updated = await database(async db => {
      await savePreference(db, key, value);
      return readPreferences(db);
    });
    setPreferences(updated);
  }, []);

  const value = useMemo(() => {
    const recordedMonth = snapshot?.data.lastRecordedMonth;
    const latestMonth = recordedMonth && recordedMonth > currentMonthKey ? recordedMonth : currentMonthKey;
    return {
      month, setMonth, currentMonthKey, latestMonth, preferencesReady,
      preferences: storedPreferences ?? DEFAULT_PREFERENCES, updatePreference, mutate, reload,
      categories: snapshot?.data.categories,
      data: snapshot?.month === month ? snapshot.data : null,
      failed: failure?.month === month
    };
  }, [month, currentMonthKey, preferencesReady, storedPreferences, updatePreference, mutate, reload, snapshot, failure]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
