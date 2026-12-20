# Daily expense report by email (Google Apps Script)

A small [Google Apps Script](https://script.google.com) can email you a summary of the day's expenses every evening: the number of records, the net total (split amounts already subtracted), a breakdown by each dropdown field, and the list of records. The email goes to `tsengyushiang@gmail.com`.

The script runs on Google's servers, so the app and your computer don't need to be open. It reads Firestore through the REST API with **your own Google account's** token. Your account owns the Firebase project, so Firestore lets it read without going through the security rules, and no key is stored in the script.

## 1. Find your user id

Open **Firebase console → Authentication → Users** and copy the **User UID** of the account you sign in to the app with. Records live under `users/{uid}`.

Also note your **project id** and **project number** (**Project settings → General**).

## 2. Create the script

1. Go to [script.google.com](https://script.google.com), signed in as the Google account that owns the Firebase project, and click **New project**. Name it `Expenses daily report`.
2. Open **Project Settings** (gear icon) and tick **Show "appsscript.json" manifest file in editor**.
3. Back in the **Editor**, open `appsscript.json` and replace its contents with:

   ```json
   {
     "timeZone": "Asia/Taipei",
     "exceptionLogging": "STACKDRIVER",
     "runtimeVersion": "V8",
     "oauthScopes": [
       "https://www.googleapis.com/auth/datastore",
       "https://www.googleapis.com/auth/script.external_request",
       "https://www.googleapis.com/auth/script.scriptapp",
       "https://www.googleapis.com/auth/script.send_mail",
       "https://mail.google.com/"
     ]
   }
   ```

4. Open `Code.gs` and replace its contents with the script below. Fill in `PROJECT_ID` and `UID`.

```js
// Emails a daily summary of the expenses app's records. See the README.
const CONFIG = {
  PROJECT_ID: 'your-firebase-project-id', // Firebase console → Project settings → Project ID
  UID: 'your-firebase-user-uid',          // Firebase console → Authentication → Users → User UID
  TO: 'tsengyushiang@gmail.com',
  SUBJECT: '每日消費報表',                  // same subject every day = one Gmail thread
  DAYS_AGO: 1,                            // 0 = report today's records, 1 = yesterday's
  SEND_WHEN_EMPTY: true,                  // send a "no records" email on days with nothing
  TIME_ZONE: 'Asia/Taipei',
  HOUR: 16,                               // installTrigger() sends at about this hour (0-23). 16 = just after Firestore's quota reset (00:00 Pacific = 16:00 Taipei in winter, 15:00 in summer)
};

// Names for the built-in form fields. Fields you add yourself carry their own label in your saved layout.
const DEFAULT_LABELS = { date: '日期', amount: '消費金額', category: '消費項目', payment: '消費方式', note: '備註' };

const BASE = () =>
  'https://firestore.googleapis.com/v1/projects/' + CONFIG.PROJECT_ID + '/databases/(default)/documents';
const USER = () => BASE() + '/users/' + CONFIG.UID;

// Never fails silently: if anything goes wrong (Firestore quota, permissions, ...), you get an email with the error instead.
function sendDailyReport() {
  try {
    buildAndSendReport();
  } catch (err) {
    sendInThread(
      '<div style="font-family:sans-serif;max-width:560px"><h2 style="margin:0 0 8px">⚠️ 每日消費報表寄送失敗</h2>' +
        '<p>報表無法產生，原因如下（例如 Firestore 配額用完）：</p>' +
        '<pre style="white-space:pre-wrap;background:#f5f5f5;padding:8px">' + esc(String((err && err.message) || err)) + '</pre></div>',
    );
  }
}

// Every report uses the same subject. Later ones are replies to the first, so Gmail keeps them in one thread.
function sendInThread(htmlBody) {
  const thread = GmailApp.search('in:sent to:' + CONFIG.TO + ' subject:"' + CONFIG.SUBJECT + '"', 0, 1)[0];
  if (thread) {
    thread.reply('請使用支援 HTML 的信箱檢視。', { htmlBody: htmlBody, name: 'Expenses' });
  } else {
    MailApp.sendEmail({ to: CONFIG.TO, subject: CONFIG.SUBJECT, htmlBody: htmlBody, name: 'Expenses' });
  }
}

function buildAndSendReport() {
  const date = Utilities.formatDate(
    new Date(Date.now() - CONFIG.DAYS_AGO * 86400000),
    CONFIG.TIME_ZONE,
    'yyyy-MM-dd',
  );

  const expenses = queryExpenses(date);
  if (!expenses.length && !CONFIG.SEND_WHEN_EMPTY) return;

  const splitTotals = splitTotalsFor(new Set(expenses.map((e) => e.id)));
  const fields = loadFields();
  const rows = expenses.map((e) => {
    const net = e.amount - (splitTotals[e.id] || 0);
    return { e: e, net: net, split: splitTotals[e.id] || 0 };
  });

  const total = rows.reduce((sum, r) => sum + r.net, 0);
  sendInThread(renderHtml(date, rows, total, fields));
}

// ---------- Firestore (REST) ----------

function api(url, options) {
  const res = UrlFetchApp.fetch(url, Object.assign({
    method: 'get',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true,
  }, options));
  const code = res.getResponseCode();
  if (code === 404) return null;
  if (code >= 300) throw new Error('Firestore ' + code + ': ' + res.getContentText());
  return JSON.parse(res.getContentText());
}

// An equality filter on `date`, so no Firestore index is needed.
function queryExpenses(date) {
  const body = {
    structuredQuery: {
      from: [{ collectionId: 'expenses' }],
      where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'EQUAL', value: { stringValue: date } } },
    },
  };
  const out = api(USER() + ':runQuery', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(body),
  });
  return out
    .filter((r) => r.document)
    .map((r) => {
      const d = decode(r.document.fields);
      d.id = r.document.name.split('/').pop();
      return d;
    })
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

// Split amounts (待分帳) are in their own collection. They are small, so read them all.
function splitTotalsFor(ids) {
  const totals = {};
  let pageToken = '';
  do {
    const page = api(USER() + '/splits?pageSize=300' + (pageToken ? '&pageToken=' + pageToken : ''));
    if (!page) break;
    (page.documents || []).forEach((doc) => {
      const s = decode(doc.fields);
      if (ids.has(s.expenseId)) totals[s.expenseId] = (totals[s.expenseId] || 0) + Number(s.amount);
    });
    pageToken = page.nextPageToken || '';
  } while (pageToken);
  return totals;
}

// The saved form layout, or the built-in default fields when none is saved.
function loadFields() {
  const doc = api(USER() + '/settings/formLayout');
  if (doc) return decode(doc.fields).fields || [];
  return [
    { id: 'category', type: 'dropdown' },
    { id: 'payment', type: 'dropdown' },
    { id: 'note', type: 'textarea' },
  ];
}

// Turns Firestore's typed values ({ stringValue: 'x' }) into plain JavaScript values.
function decode(v) {
  if (v === undefined || v === null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('mapValue' in v) return decode(v.mapValue.fields || {});
  const out = {};
  Object.keys(v).forEach((k) => { out[k] = decode(v[k]); });
  return out;
}

// ---------- Email ----------

const money = (n) => (n < 0 ? '-' : '') + 'NT$' + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const labelOf = (f) => f.label || DEFAULT_LABELS[f.id] || (f.labelKey || '').split('.').pop() || f.id;
const answer = (e, id) => (e.values && e.values[id] != null ? e.values[id] : e[id] != null ? e[id] : '');

function optionLabel(field, value) {
  const o = (field.options || []).filter((x) => x.value === value)[0];
  return o ? o.label || o.value : value;
}

function renderHtml(date, rows, total, fields) {
  const dropdowns = fields.filter((f) => f.type === 'dropdown');
  const th = 'style="text-align:left;padding:6px 8px;border-bottom:1px solid #ddd;color:#666;font-weight:normal"';
  const td = 'style="padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top"';
  const right = 'style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap"';

  let html = '<div style="font-family:sans-serif;max-width:560px">';
  html += '<h2 style="margin:0 0 4px">' + esc(date) + ' 消費報表</h2>';
  html += '<p style="margin:0 0 16px;color:#666">共 ' + rows.length + ' 筆</p>';
  html += '<p style="font-size:28px;margin:0 0 20px"><b>' + money(total) + '</b></p>';

  if (!rows.length) return html + '<p>這天沒有消費紀錄。</p></div>';

  dropdowns.forEach((f) => {
    const sums = {};
    rows.forEach((r) => {
      const label = optionLabel(f, answer(r.e, f.id)) || '（未填）';
      sums[label] = (sums[label] || 0) + r.net;
    });
    html += '<h3 style="margin:16px 0 4px">' + esc(labelOf(f)) + '</h3><table style="border-collapse:collapse;width:100%">';
    Object.keys(sums)
      .sort((a, b) => sums[b] - sums[a])
      .forEach((k) => { html += '<tr><td ' + td + '>' + esc(k) + '</td><td ' + right + '>' + money(sums[k]) + '</td></tr>'; });
    html += '</table>';
  });

  html += '<h3 style="margin:20px 0 4px">明細</h3><table style="border-collapse:collapse;width:100%">';
  html += '<tr><th ' + th + '>項目</th><th ' + th + ' align="right">金額</th></tr>';
  rows.forEach((r) => {
    const parts = fields
      .filter((f) => f.id !== 'amount' && f.id !== 'date')
      .map((f) => {
        const v = answer(r.e, f.id);
        return v === '' ? '' : f.type === 'dropdown' ? optionLabel(f, v) : v;
      })
      .filter(Boolean);
    const amount = r.split
      ? money(r.net) + '<br><small style="color:#999">原 ' + money(r.e.amount) + '，待分帳 ' + money(r.split) + '</small>'
      : money(r.net);
    html += '<tr><td ' + td + '>' + esc(parts.join(' · ')) + (r.e.splitPending ? ' 🔖' : '') + '</td><td ' + right + '>' + amount + '</td></tr>';
  });
  html += '</table>';
  html += '<p style="color:#999;font-size:12px;margin-top:20px">🔖 = 待分帳。金額已扣除待分帳。</p></div>';
  return html;
}

// ---------- Schedule ----------

// Run this once. It replaces any earlier trigger, so running it again never sends duplicates.
function installTrigger() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'sendDailyReport')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendDailyReport')
    .timeBased()
    .everyDays(1)
    .atHour(CONFIG.HOUR)
    .inTimezone(CONFIG.TIME_ZONE)
    .create();
}
```

## 3. Point the script at the Firebase project

A new script uses a hidden Google Cloud project that doesn't have Firestore. Without this step the first run fails with `Cloud Firestore API has not been used in project ...`.

1. In the script's **Project Settings → Google Cloud Platform (GCP) Project**, click **Change project**.
2. Enter the **project number** of your Firebase project and click **Set project**.
3. If it asks for an OAuth consent screen, open the link, choose **External** (or **Internal** if you use Google Workspace), fill in an app name and your email, and add `tsengyushiang@gmail.com` as a test user. You don't need to publish the app.

## 4. Authorize and test

1. In the editor, pick `sendDailyReport` in the function dropdown and click **Run**.
2. Google asks you to authorize. If it says **Google hasn't verified this app**, click **Advanced → Go to Expenses daily report (unsafe)** and allow it. The warning appears because it's your own unpublished script.
3. Check the inbox of `tsengyushiang@gmail.com`. Add a record in the app first, or the email says there are no records.
4. Pick `installTrigger` and click **Run** once. The report is now sent every day at about 16:00 (Taipei), right after Firestore's daily quota reset. Check it under **Triggers** (clock icon).

## Changing it

| To change | Edit |
| --- | --- |
| Send time | `HOUR`, then run `installTrigger` again. The default 16 follows the Firestore quota reset; use 15 during US daylight saving time (March to November). The default `DAYS_AGO: 1` reports the whole previous day |
| Report today instead of yesterday | `DAYS_AGO: 0` (records added after the send time are missed) |
| Skip days with no records | `SEND_WHEN_EMPTY: false` |
| Another recipient | `TO` |

## Notes

- **Read-only.** The script only reads Firestore. It never writes, and the app's security rules are unchanged.
- **Cost.** One query for the day's records, one read of the splits collection and one read of the layout. That is a few reads a day, far inside the free tier.
- **Dropdown names** come from your saved form layout, so renamed options show their current name. An option you deleted from the layout shows its stored value.
- **Limits.** `MailApp` allows about 100 emails a day on a free Google account, and a script run can last up to 6 minutes. One email a day is far below both.
- **Failures.** If the report can't be built (for example the Firestore quota is used up), the script still emails `TO` a "報表失敗" message with the error. Apps Script itself only emails you if that failure email can't be sent either. See details under **Executions** in the script editor.

| Error | Fix |
| --- | --- |
| 專案編號無效 / `Invalid project number` when setting the GCP project | Check these in order: (1) enter the all-digit **project number** (for example `123456789012`), not the project id such as `my-project`, with no spaces; (2) the script and the Firebase project are on the **same Google account**, so open script.google.com in the account that owns the Firebase project (check the avatar at the top right, and the `/u/0/` part of the URL if you're signed in to several accounts); (3) that account has **Editor** or **Owner** on the project (Google Cloud Console → IAM); (4) both are under the same Workspace organization, or both are personal accounts, because a personal script can't be moved to a project owned by an organization. |
| `Firestore 429: Quota exceeded` (`RESOURCE_EXHAUSTED`) | Firestore's quota ran out, and the script's three requests are far too few to cause that. Open Firebase console → Firestore Database → **Usage** and look at today's reads. The free Spark plan allows 50,000 reads a day, and the quota resets at midnight Pacific time (16:00 Taipei in winter, 15:00 in summer; the default send time is 16:00, so use `HOUR: 15` in summer). If reads are at the limit, wait for the reset or upgrade to the Blaze plan, which still has the same free amount. If reads are low, open Google Cloud Console → APIs & Services → **Cloud Firestore API → Quotas** for the project from step 3 and see which limit is at 100%. |
| `指定的權限不足，無法呼叫 ScriptApp.getProjectTriggers` (`script.scriptapp`) | `appsscript.json` is missing the `https://www.googleapis.com/auth/script.scriptapp` scope. Add it (step 2), then run `installTrigger` again and click **Allow** when Google asks for the new permission. |
| `Cloud Firestore API has not been used in project ...` | Step 3 isn't done, or the script points at the wrong project. |
| `Firestore 403: Missing or insufficient permissions` | The Google account running the script has no role on the Firebase project. Use the account that owns it, or give it **Cloud Datastore User** in Google Cloud Console → IAM. |
| `Firestore 400: ... Invalid project` | `PROJECT_ID` is wrong. Use the project **id**, not the project number or name. |
| Email says no records, but you added some | `UID` is the wrong account, or `DAYS_AGO` points at another day. Records are matched by their `date` field. |
