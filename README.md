# Monthmark

Monthmark is a personal expense tracker for Android. Record money coming in as budget additions and money going out as expenses. Every month has its own ledger and balance. Data lives in the app’s private SQLite database.

## Run and verify

Use Node.js 22.13 or later. From this folder in PowerShell:

```powershell
npm.cmd ci
npm.cmd test
npx.cmd expo install --check
npm.cmd run bundle:android
```

The automated tests use SQLite and the same migration, repository, and backup code as the app. They cover the ₹10,000 → ₹9,900 → ₹11,900 → ₹11,850 workflow, editing and deleting transactions, moving an expense across a year boundary, persistence after reopening the database, category management, overspending, analytics, CSV escaping, and backup restore with rollback. The Android export compiles the release JavaScript and bundles its local assets.

For interactive development with Android Studio and a running Android emulator or USB-connected development phone, use `npm.cmd run android`.

## Build and install the APK

Run these commands from this folder. The first build needs an Expo account and an Android signing key. EAS can generate the key when prompted. Keep the same signing key for future updates.

Version 1.0.1 changes the native Android window and splash backgrounds. Install a newly built APK over the existing app to apply the fix and keep the local ledger.

```powershell
$env:EAS_NO_VCS = '1'
$env:EAS_PROJECT_ROOT = (Get-Location).Path
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest init
npx.cmd eas-cli@latest build --platform android --profile apk
```

Download the signed APK from the build link printed by EAS. Open it on the phone and follow the Android installation prompt, or install it over USB with Android platform tools:

```powershell
adb install -r "C:\path\to\Monthmark.apk"
```

EAS uses an internet connection to create the APK. The installed app works offline and opens directly without an Expo account. [Expo APK build and installation instructions](https://docs.expo.dev/build-reference/apk/)

## Test the installed release

These checks require a phone or an Android emulator running the signed APK.

1. Turn on airplane mode before the first launch. Set a ₹10,000 budget, record ₹100 of spending, and check for ₹9,900 left.
2. Add ₹2,000 to the budget. Create the **Daily Office Bus Travel** category and record ₹50 in it. Confirm ₹11,850 on Overview and ₹150 spent in Insights.
3. Edit the ₹50 expense to ₹75.25, then delete it from History. Confirm the balance moves to ₹11,824.75 and then to ₹11,900.
4. Switch to a previous month. Verify that its balance and history are separate. Return to the current month and force-stop and reopen Monthmark. Verify the original ledger is present.
5. Export a JSON backup and a CSV to an Android Documents subfolder. Make a change, then choose the exported JSON in **Restore backup**. Confirm the restored ledger matches the backup. Repeat with the confirmation cancelled and verify the current ledger stays in place.
6. Switch to dark mode and change the date format. Reopen the app and check that both preferences persist. Verify that the keyboard, date picker, and Android back button work in add and edit forms.
7. In both themes, open Add Transaction from Overview and press Android Back. Open a transaction from History, choose Edit, open Manage Categories from the category picker, and return through both screens. Repeat with the keyboard open and the in-app back buttons. Watch the screen edges and the full screen for a white flash. Verify History keeps its filters when switching months.

## Data and preferences

- Each transaction is assigned to a month by its local calendar date. New entries in a past month default to its first day. New entries in the current month default to today.
- Amounts are stored as whole paise. A zero-budget month can still contain expenses, and a negative balance signals overspending. Budget utilization is unavailable until the month has a budget addition.
- The JSON backup contains every month’s transactions and categories. Restore replaces that ledger in one SQLite transaction and keeps the phone’s appearance and date preferences. CSV exports include all transactions and are designed for spreadsheets.
- Android can erase the private SQLite database when the app is uninstalled. Save a backup in a folder outside the app before uninstalling.

