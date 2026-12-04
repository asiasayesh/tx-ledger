const dict = {
  fa: {
    dir: 'rtl',
    locale: 'fa-IR-u-ca-persian',
    digits: '۰۱۲۳۴۵۶۷۸۹',
    next: 'en',
    title: 'دفتر اسناد',
    lang: 'EN',
    new: 'سند جدید',
    settings: 'تنظیمات',
    install: 'نصب',
    installHint: 'پنجره جدا، بدون زبانه',
    appearance: 'نمایش',
    language: 'زبان',
    theme: 'حالت',
    light: 'روشن',
    dark: 'تیره',
    letterhead: 'سربرگ',
    tagline: 'شعار',
    sample: 'شرکت نمونه',
    logo: 'نشان',
    clearLogo: 'حذف نشان',
    palette: 'رنگ',
    ink: 'مشکی',
    slate: 'سربی',
    sand: 'خاکی',
    blue: 'آبی',
    sea: 'دریا',
    green: 'سبز',
    plum: 'بنفش',
    rose: 'سرخ',
    data: 'داده',
    backup: 'پشتیبان‌گیری',
    merge: 'افزودن اسناد',
    replace: 'جایگزینی',
    close: 'بستن',
    backupHint: 'بکاب',
    mergeHint: 'سند تازه اضافه می‌شود. سند موجود با فایل به‌روز می‌شود.',
    replaceHint: 'پایگاه این مرورگر با فایل عوض می‌شود.',
    wipe: 'پاک‌سازی',
    wipeHint: 'همه سندها و طرف حساب‌ها از این مرورگر پاک می‌شود.',
    wipeAsk: 'همه سندها و طرف حساب‌ها پاک شود؟',
    wipeAgain: 'برگشت ندارد. دوباره پاک شود؟',
    backed: 'پشتیبان شد',
    merged: 'افزوده شد',
    replaced: 'جایگزین شد',
    wiped: 'پاک شد',
    mergeAsk: 'سندهای این فایل اضافه شود؟ سند موجود با فایل به‌روز می‌شود.',
    replaceAsk: 'پایگاه داده فعلی با این فایل جایگزین شود؟',
    remoteWhere: 'محل پشتیبان',
    offline: 'آفلاین',
    online: 'آنلاین',
    repo: 'مخزن',
    token: 'توکن',
    repoHint: 'https://github.com/owner/repo',
    tokenHint: 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    backupRemote: 'پایگاه در مخزن ذخیره می‌شود',
    mergeRemote: 'سند تازه از مخزن اضافه می‌شود. سند موجود با مخزن به‌روز می‌شود.',
    replaceRemote: 'پایگاه این مرورگر با نسخه مخزن عوض می‌شود.',
    remoteOk: 'مخزن در دسترس است',
    remoteEmpty: 'هنوز پشتیبانی در مخزن نیست',
    remoteDenied: 'توکن پذیرفته نشد',
    remoteMissing: 'مخزن پیدا نشد',
    remotePublic: 'مخزن عمومی است',
    remoteBad: 'نشانی مخزن گیت‌هاب نیست',
    remoteNeed: 'نشانی مخزن و توکن لازم است',
    print: 'چاپ',
    ledger: 'چاپ دفتر',
    statement: 'گردش حساب',
    detail: 'شرح',
    debit: 'بدهکار',
    credit: 'بستانکار',
    mark: 'تشخیص',
    markDebit: 'بد',
    markCredit: 'بس',
    buyFor: 'خرید بابت فاکتور',
    saleFor: 'فروش بابت فاکتور',
    payFor: 'پرداخت بابت فاکتور',
    recvFor: 'دریافت بابت فاکتور',
    edit: 'ویرایش',
    save: 'ذخیره',
    saved: 'ذخیره شد',
    failed: 'ذخیره نشد',
    cancel: 'انصراف',
    cancelled: 'باطل',
    del: 'حذف ردیف',
    delAsk: 'این ردیف حذف شود؟',
    need: 'الزامی',
    search: 'جستجو در نام، نوع و شرح',
    last: 'آخرین',
    days: 'روز',
    from: 'از',
    to: 'تا',
    byDate: 'تاریخ',
    byDesc: 'شرح',
    resize: 'تغییر عرض',
    serial: 'شماره',
    date: 'تاریخ',
    party: 'صورتحساب',
    pick: 'انتخاب طرف حساب',
    partyName: 'نام خریدار',
    person: 'شخص',
    company: 'شرکت',
    other: 'متفرقه',
    all: 'همه',
    sale: 'فروش',
    buy: 'خرید',
    phone: 'تلفن',
    fax: 'فکس',
    mobile: 'همراه',
    entities: 'طرف حساب‌ها',
    allEntities: 'همه طرف حساب‌ها',
    name: 'نام',
    kind: 'نوع',
    records: 'اسناد',
    balance: 'مانده',
    theyOwe: 'طلب ما',
    weOwe: 'بدهی ما',
    settled: 'تسویه',
    addEntity: 'طرف حساب جدید',
    payments: 'دریافت‌ها',
    note: 'توضیح',
    amount: 'مبلغ',
    addPay: 'دریافت جدید',
    items: 'اقلام فروخته‌شده',
    copy: {
      buy: {
        items: 'اقلام خریداری‌شده',
        description: 'کالا',
        unit: 'بهای واحد',
        total: 'بهای کل',
        payments: 'پرداخت‌ها',
        addPay: 'پرداخت جدید',
        paid: 'پرداختی',
        party: 'خرید از',
        partyName: 'نام فروشنده',
      },
    },
    paid: 'دریافتی',
    rest: 'مانده این سند',
    prior: 'مانده قبلی',
    debt: 'مانده طرف حساب',
    row: 'ردیف',
    description: 'شرح کالا',
    qty: 'تعداد',
    unit: 'قیمت واحد',
    total: 'قیمت کل',
    addRow: 'ردیف جدید',
    sum: 'جمع کل',
    words: 'مبلغ کل به حروف',
    currency: 'ریال',
    recent: 'آخرین اسناد',
    cards: 'کارت',
    rows: 'فهرست',
    empty: 'هنوز سندی ثبت نشده',
    none: 'موردی یافت نشد',
  },
  en: {
    dir: 'ltr',
    locale: 'en-GB',
    digits: '0123456789',
    next: 'fa',
    title: 'Tx Ledger',
    lang: 'فا',
    new: 'New record',
    settings: 'Settings',
    install: 'Install',
    installHint: 'Separate window, no tab',
    appearance: 'Appearance',
    language: 'Language',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    letterhead: 'Letterhead',
    tagline: 'Tagline',
    sample: 'Sample company',
    logo: 'Logo',
    clearLogo: 'Remove logo',
    palette: 'Color',
    ink: 'Ink',
    slate: 'Slate',
    sand: 'Sand',
    blue: 'Blue',
    sea: 'Sea',
    green: 'Green',
    plum: 'Violet',
    rose: 'Rose',
    data: 'Data',
    backup: 'Backup',
    merge: 'Add records',
    replace: 'Replace',
    close: 'Close',
    backupHint: 'Download a copy of the database',
    mergeHint:
      'Add records that are not here. Records already here are updated from the file.',
    replaceHint: 'Swap the database in this browser for the file.',
    wipe: 'Wipe',
    wipeHint: 'Erase every record and entity in this browser.',
    wipeAsk: 'Erase all records and entities in this browser?',
    wipeAgain: 'This cannot be undone. Erase everything?',
    backed: 'Backed up',
    merged: 'Records added',
    replaced: 'Replaced',
    wiped: 'Wiped',
    mergeAsk:
      'Add records from this file? Records already here are updated from the file.',
    replaceAsk: 'Replace the current database with this file?',
    remoteWhere: 'Where backup, add, and replace read and write',
    offline: 'Offline',
    online: 'Online',
    repo: 'Repository',
    token: 'Token',
    repoHint: 'https://github.com/owner/repo',
    tokenHint: 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    backupRemote: 'Upload the database to the repository',
    mergeRemote:
      'Add records from the repository. Records already here are updated from it.',
    replaceRemote:
      'Swap the database in this browser for the one in the repository.',
    remoteOk: 'Repository reachable',
    remoteEmpty: 'No backup in the repository yet',
    remoteDenied: 'Token was rejected',
    remoteMissing: 'Repository not found',
    remotePublic: 'Repository is public',
    remoteBad: 'Use a github.com repository URL',
    remoteNeed: 'Repository and token required',
    print: 'Print',
    ledger: 'Print ledger',
    statement: 'Account ledger',
    detail: 'Detail',
    debit: 'Debit',
    credit: 'Credit',
    mark: 'Mark',
    markDebit: 'Dr',
    markCredit: 'Cr',
    buyFor: 'Purchase for invoice',
    saleFor: 'Sale for invoice',
    payFor: 'Payment for invoice',
    recvFor: 'Receipt for invoice',
    edit: 'Edit',
    save: 'Save',
    saved: 'Saved',
    failed: 'Not saved',
    cancel: 'Cancel',
    cancelled: 'Cancelled',
    del: 'Remove row',
    delAsk: 'Remove this row?',
    need: 'Required',
    search: 'Search name, type, and description',
    last: 'Last',
    days: 'days',
    from: 'From',
    to: 'To',
    byDate: 'Date',
    byDesc: 'Description',
    resize: 'Resize',
    serial: 'No.',
    date: 'Date',
    party: 'Invoice to',
    pick: 'Choose entity',
    partyName: 'Buyer name',
    person: 'Person',
    company: 'Company',
    other: 'Other',
    all: 'All',
    sale: 'Sale',
    buy: 'Purchase',
    phone: 'Tel',
    fax: 'Fax',
    mobile: 'Mobile',
    entities: 'Entities',
    allEntities: 'All entities',
    name: 'Name',
    kind: 'Type',
    records: 'Records',
    balance: 'Balance',
    theyOwe: 'They owe us',
    weOwe: 'We owe them',
    settled: 'Settled',
    addEntity: 'Add entity',
    payments: 'Payments',
    note: 'Note',
    amount: 'Amount',
    addPay: 'Add payment',
    items: 'Items sold',
    copy: {
      buy: {
        items: 'Purchased items',
        description: 'Item',
        unit: 'Unit cost',
        total: 'Total cost',
        payments: 'Payments',
        addPay: 'Add payment',
        paid: 'Paid',
        party: 'Purchase from',
        partyName: 'Seller name',
      },
    },
    paid: 'Received',
    rest: 'This invoice',
    prior: 'Previous balance',
    debt: 'Entity balance',
    row: '#',
    description: 'Description',
    qty: 'Qty',
    unit: 'Unit price',
    total: 'Total',
    addRow: 'Add row',
    sum: 'Total',
    words: 'Total in words',
    currency: 'IRR',
    recent: 'Recent records',
    cards: 'Cards',
    rows: 'List',
    empty: 'No records yet',
    none: 'Nothing found',
  },
}

export const lang = () => document.documentElement.lang
export const text = (k, l) => dict[l]?.[k] ?? ''
export const t = new Proxy({}, { get: (_, k) => dict[lang()]?.[k] ?? k })
export const tr = (v) => v?.[lang()] ?? v
export const ts = (side, k) => dict[lang()]?.copy?.[side]?.[k] ?? t[k]

export const ascii = (s) =>
  String(s ?? '').replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt() & 15)
export const toNum = (s) =>
  parseFloat(
    ascii(s)
      .replace(/[,٬\s]/g, '')
      .replace('٫', '.'),
  ) || 0
export const digits = (s) => String(s ?? '').replace(/\d/g, (d) => t.digits[d])
export const num = (n) => new Intl.NumberFormat(t.locale).format(n || 0)
export const money = (n) =>
  new Intl.NumberFormat(t.locale, {
    signDisplay: n ? 'always' : 'auto',
  }).format(n || 0)
const dir = (n) => Math.sign(n) || 0
const senseKey = { 1: 'theyOwe', [-1]: 'weOwe', 0: 'settled' }
const poleKey = { 1: 'plus', [-1]: 'minus', 0: 'zero' }
const ways = { minus: -1, plus: 1 }
export const sense = (n) => t[senseKey[dir(n)]]
export const pole = (n) => poleKey[dir(n)]
export const signed = (mark, n) => (ways[mark] ?? 1) * toNum(n)
const dec = () =>
  new Intl.NumberFormat(t.locale)
    .formatToParts(1.1)
    .find((p) => p.type === 'decimal').value
export const grouped = (
  s,
  raw = ascii(s)
    .replace(/٫/g, '.')
    .replace(/[^\d.]/g, ''),
  dot = raw.indexOf('.'),
) => {
  const whole = (dot < 0 ? raw : raw.slice(0, dot)).replace(/^0+(?=\d)/, '')
  const frac = dot < 0 ? null : raw.slice(dot + 1).replace(/\./g, '')
  const shown = whole || (dot < 0 ? '' : '0')
  return shown ? `${num(shown)}${frac == null ? '' : dec() + digits(frac)}` : ''
}
export const date = (ms) =>
  new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium' }).format(ms)

const ones = [
  '',
  'یک',
  'دو',
  'سه',
  'چهار',
  'پنج',
  'شش',
  'هفت',
  'هشت',
  'نه',
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
]
const tens = [
  '',
  '',
  'بیست',
  'سی',
  'چهل',
  'پنجاه',
  'شصت',
  'هفتاد',
  'هشتاد',
  'نود',
]
const hundreds = [
  '',
  'یکصد',
  'دویست',
  'سیصد',
  'چهارصد',
  'پانصد',
  'ششصد',
  'هفتصد',
  'هشتصد',
  'نهصد',
]
const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد']
const tri = (n, r = n % 100) =>
  [
    hundreds[(n / 100) | 0],
    r < 20 ? ones[r] : tens[(r / 10) | 0],
    r < 20 ? '' : ones[r % 10],
  ]
    .filter(Boolean)
    .join(' و ')
const chunks = (n) => (n ? [n % 1000, ...chunks(Math.floor(n / 1000))] : [])

export const words = (n) =>
  chunks(Math.floor(n))
    .map((c, i) => c && `${tri(c)} ${scales[i]}`.trim())
    .filter(Boolean)
    .reverse()
    .join(' و ') || 'صفر'

const rules = {
  t: (el, v) => (el.textContent = v),
  hint: (el, v) => (el.placeholder = v),
  label: (el, v) => (el.ariaLabel = el.title = v),
}

const translate = () =>
  Object.entries(rules).flatMap(([k, f]) =>
    [...document.querySelectorAll(`[data-${k}]`)].map((el) =>
      f(el, t[el.dataset[k]]),
    ),
  )

export const setLang = (l) => {
  const code = dict[l] ? l : 'en'
  Object.assign(document.documentElement, {
    lang: code,
    dir: dict[code].dir,
  })
  document.title = t.title
  localStorage.lang = code
  translate()
}
