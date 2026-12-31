# Store Management v2 — requirements

The project is being rebuilt from scratch. This file is the single record of what v2 must do, so
the build can start from it without re-reading old conversations.

## How this file is kept

- **Confirmed pages** hold requirements. A page moves there only after the owner says its design
  is ready. Nothing in that section is a guess.
- **Awaiting confirmation** holds pages that are designed but not approved. Their decisions may
  still change.
- **Backlog** holds every feature or change the owner has asked for that has no design yet.
- **Open questions** holds decisions nobody has made yet. They block the build of the item they
  are listed under.
- Each requirement is tagged: `[kept]` behaves as in v1, `[changed]` differs from v1, `[new]` did
  not exist in v1. v1's behaviour is described in `spec.md`.

Designs: [loading and sign-in](https://claude.ai/artifact/9Fuw3c48USEhDr3RYdoS8b) ·
[navigation and selling](https://claude.ai/artifact/SJH1WsXNWqm4sUa6BpAQtE) ·
[design system](https://claude.ai/artifact/7ptvrAgWwB6J8M4NjPf9As)

---

## Ground rules (confirmed)

- **G1 `[changed]` One app.** Admin and POS are merged into a single app with one sign-in. Selling
  is a section of it. What a person sees follows their permissions.
- **G2 `[changed]` The lock covers the whole app**, not only selling.
- **G3 `[changed]` Devices:** phones and the Samsung Galaxy Tab A11+. Touch first; a laptop is
  secondary.
- **G4 `[kept]` Look:** as soft as v1 — the teal theme, Tajawal, rounded controls, white cards on
  a pale page.
- **G5 `[changed]` Scope:** the way screens work is open to change, not only how they look.
  Features are added and steps are removed where that makes the work easier.
- **G6 `[new]` Rebuild:** v2 is built from zero. Every v1 feature that survives is written here as
  a requirement once its page is confirmed; nothing is assumed to carry over silently.

---

## Confirmed pages

### 1. Loading and sign-in — confirmed 2026-12-31

Screens: loading, sign-in, lock (choose person), lock (passcode), forgot password; tablet sign-in
and tablet lock.

**Loading**

- **1.1 `[kept]`** Pale teal background (`#B5D3CB`), the shop's logo mark centred, three pulsing
  dots under it.
- **1.2 `[changed]`** No "POS" label: there is one app now. The line under the dots reads
  "جارٍ فتح التطبيق".
- **1.3 `[kept]`** With reduced motion on, nothing moves.

**Sign-in**

- **1.4 `[kept]`** Email and password. The password field has a show/hide button.
- **1.5 `[kept]`** One error message area above the fields, for: wrong email or password, too many
  attempts, deactivated account.
- **1.6 `[changed]`** Passkey / Face ID is a **small round icon button on the same row as the
  sign-in button**. The sign-in button takes the rest of the row. No text on the icon button; it
  has a label for screen readers.
- **1.7 `[changed]`** Language is a **dropdown menu**: a pill showing the current language that
  opens a list of العربية, English, עברית, each written in its own language, with a check on the
  current one.
- **1.8 `[changed]`** The logo stands alone. **No shop name or tagline text beside or under it**,
  on any sign-in or lock screen.
- **1.9 `[kept]`** Links: "نسيت كلمة المرور؟", and "الدخول برمز الدخول" when this device already
  has people on it.
- **1.10 `[new]`** Tablet layout: a dark teal panel with the white logo, centred and large, on one
  side; the form on the other. Phone layout: one column.

**Lock — choose person**

- **1.11 `[changed]`** Title "من يستخدم التطبيق؟" (was "من يبيع الآن؟"), subtitle "اختر اسمك ثم
  اكتب رمزك."
- **1.12 `[kept]`** Lists the people who have signed in on this device: avatar, name, role.
- **1.13 `[kept]`** A person locked out after too many wrong codes is shown in amber with the
  reason, and tapping them goes to the password sign-in.
- **1.14 `[kept]`** Link "الدخول بالبريد وكلمة المرور".
- **1.15 `[new]`** On the tablet, the people list and the number pad are **one screen**: pick a
  name on one side, type the code on the other.

**Lock — passcode**

- **1.16 `[kept]`** A 6-digit passcode. It only reopens a device the person already signed in on;
  it is never a way to sign in on a new device. The server checks every try.
- **1.17 `[new]`** An **on-screen number pad** with large round keys, instead of the device
  keyboard. Six dots show how many digits are typed. Digits are 0–9 in every language and the pad
  is not mirrored in Arabic.
- **1.18 `[new]`** The pad has a **passkey / Face ID key** in the bottom row, opposite the delete
  key.
- **1.19 `[kept]`** Wrong code: the dots turn red with "رمز غير صحيح. حاول مرة أخرى." Five wrong
  codes: the pad is replaced by a notice and a button to sign in with the password.
- **1.20 `[kept]`** "شخص آخر" goes back to the people list. The app locks by itself after the
  number of minutes in Settings.

**Forgot password**

- **1.21 `[kept]`** Asks for the email and sends a single-use, time-limited link. The answer never
  reveals whether the address exists.
- **1.22 `[kept]`** After sending: "تحقق من بريدك", a button back to sign-in, and "لم يصل؟ أرسل
  مرة أخرى".

**Sizes**

- **1.23 `[changed]`** On these screens, fields and main buttons are 48px tall and every tap
  target is at least 44px.

**Added 2026-12-31, from the owner's answers**

- **1.24 `[new]`** The passkey / Face ID key on the passcode pad (1.18) is shown **only for a
  person who has a passkey on this device**. For everyone else that slot is empty and the code is
  the only way in.
- **1.25 `[new]`** The language dropdown (1.7) is also on the lock screens: choose person,
  passcode, and the tablet lock.
- **1.26 `[kept]` First sign-in, password.** The emailed link opens "اختر كلمة المرور": the new
  password, the same again, a show/hide button on each, and the rule "8 أحرف على الأقل" which
  turns green once met. A used or expired link shows "الرابط لم يعد صالحاً" with a button to ask
  for a new one.
- **1.27 `[new]` First sign-in, passcode.** Right after the password the person chooses a 6-digit
  code on the same number pad, then types it again. If the two differ: "الرمزان غير متطابقين"
  and they start over. Then "تم حفظ الرمز" and a button to open the app.

---

## Awaiting confirmation

### 2. Navigation and selling — designed, not confirmed

Decisions the owner has made so far on this page:

**Navigation**

- **2.1 `[new]`** Phone: a bottom bar with five items — الرئيسية, الطلبات, بيع (in the middle),
  المنتجات, المزيد. Everything else lives under المزيد.
- **2.2 `[new]`** The phone bar is a **floating frosted-glass pill**: semi-transparent, blurring
  what scrolls behind it, with a nearly solid fallback where blur is slow or unsupported. The
  active item is a solid teal pill.
- **2.3 `[new]`** Tablet: a solid dark teal icon menu at the side — الرئيسية, بيع, الطلبات,
  المنتجات, الزبائن, المزيد — with the account avatar at the bottom. No glass there.

**Selling screen**

- **2.4 `[changed]`** One search field for name or barcode, with a **search-by-image button inside
  it** and a scan-barcode button beside it.
- **2.5 `[kept]`** Category chips with each category's product count, "الكل" first.
- **2.6 `[kept]`** A photo grid: 2 per row on the phone, 4 on the tablet. The whole card is the
  button. Sold-out products stay visible, dimmed and disabled.
- **2.7 `[changed]`** A product card shows how many of it are in the cart, and stock as a coloured
  pill: green in stock, amber for the last two, red sold out.
- **2.8 `[kept]`** "بيع سريع" (quick sell) button on the selling screen.
- **2.9 `[kept]`** Phone: a bar above the navigation shows the piece count and total and opens the
  cart. Tablet: the cart is a fixed panel at the side.

**Cart**

- **2.10 `[changed]`** Each cart line has two rows. First row: product name and option, with a red
  **bin button at the end of that row**. Second row: the quantity field, with the line price at
  the other end.
- **2.11 `[changed]`** Quantity field: one white pill, **32px tall, number at 16px**, minus on one
  side and plus on the other. **Minus is always shown and is disabled at 1.** Plus is disabled
  when the quantity reaches the stock. The tap area of each button is 44px even though it looks
  smaller.
- **2.12 `[changed]`** The button that empties the cart is labelled **"حذف الكل"**, on phone and
  tablet.
- **2.13 `[kept]`** "إتمام البيع" is the only solid teal button in the cart.
- **2.14 `[changed]`** Under it are two buttons only: واتساب and دين. There is no separate gift
  button (see 2.17).
- **2.14a `[changed]` Discounted line.** A line with a discount shows its **price before the
  discount struck through**, beside the new price in red.
- **2.14b `[changed]` Cart summary.** When anything in the cart is discounted, the cart shows
  "السعر قبل الخصم", then "الخصم" in red, then the total. With no discount it shows the total
  only.
- **2.15 `[kept]`** A row to pick the customer, and a row labelled "خصم أو هدية".

**Discount or gift**

- **2.16 `[kept]`** A discount applies to the whole order or to one piece, as a percentage or a
  fixed amount. A percentage is rounded up to a whole shekel. The screen shows **the price before
  the discount, the discount, and the price after it** — for the piece when a piece is chosen,
  for the order when the order is.
- **2.17 `[changed]` A gift is part of the discount screen**, as a third type beside percentage
  and amount, because a gift can be the whole order or a single piece. Choosing it hides the
  number field, and the summary reads "هدية" and "يدفع الزبون". In v1 a gift was a separate kind
  of order and could not be one piece of a paid order.

**Customer**

- **2.18 `[kept]`** Search by name or phone, pick from the list, or add a new customer (name,
  phone, optional WhatsApp number, address, note). A sale needs no customer.
- **2.19 `[changed]`** A customer who owes money shows a red "عليه" amount in the list.

**WhatsApp order**

- **2.20 `[kept]`** Phone first; a repeat customer is suggested from the number and fills in their
  details. Then name, address, optional Google Maps link, and a separate WhatsApp number only when
  it differs from the phone.
- **2.21 `[kept]`** The screen says the money is collected later from the delivery company and
  does not enter the drawer now.

**Gift — rules (owner's answers)**

- **2.22 `[changed]`** Who may give a gift is a **permission**, set on the Permissions screen.
  As shipped, **every role has it**. (v1: Admin and Manager only.)
- **2.23 `[kept]`** A gifted piece or order is recorded and reported **as a gift**, never as a
  100% discount.

**Variant picker**

- **2.24 `[kept]`** Tapping a product that has variants opens a picker: colour chips, size chips,
  the stock of the chosen combination, a quantity field and "إضافة إلى السلة" with the line
  total. A size that is sold out in the chosen colour is struck through and disabled.

**Payment**

- **2.25 `[changed]`** "إتمام البيع" opens a payment step: the amount due, a field for the cash
  received with quick amounts, and "الباقي للزبون" worked out live. If the cash is short it says
  "ينقص" in amber and the confirm button is disabled.
- **2.26 `[new]`** After confirming: "تم البيع", how much entered the drawer, the change to give
  back, "بيع جديد" and "عرض الطلب".

**Quick sell**

- **2.27 `[kept]`** A name, a price and a quantity for a piece that is not in the catalogue. It is
  sold now and completed later. A line on the screen says so.

**Selling on credit**

- **2.28 `[kept]`** Needs a customer. Shows what they already owe, a field for what is paid now,
  the total, the amount paid and what remains on the customer.
- **2.29 `[changed]`** Each piece has a two-way switch: "أخذها" or "في المحل", for pieces that
  stay in the shop until paid.

**More**

- **2.30 `[new]`** المزيد opens a page: the account card at the top, then tiles — الزبائن,
  الموردون, المصاريف, الصندوق, التقارير, الموافقات (with a count of what is waiting), طباعة
  الملصقات, المستخدمون, الصلاحيات, إعدادات المتجر — then "قفل التطبيق" and "تسجيل الخروج". A
  tile the person has no permission for is not shown.

**Tablet**

- **2.31 `[new]`** On the tablet, discount, customer, WhatsApp order, variant picker, payment,
  quick sell and credit all open **in the cart panel's place**, with the product grid still
  visible beside them. They are not separate pages.

**Open questions for page 2**

- **Q6.** Not designed yet: the sale's receipt / order page that "عرض الطلب" opens, and paying by
  anything other than cash (if the shop takes it).

---

## Backlog (asked for, no design yet)

- **B1 `[changed]` Barcode printing in a distinctive style.** What "distinctive" means is not
  defined yet: the label's look, or the way it is printed.
- **B2 `[new]` Search by image**, and every search field in the app searching by name, barcode
  and image. Needs an image-recognition model running on the shop's own server (no paid outside
  services).
- **B3 `[new]` Bulk edit of products.** Which fields are editable in bulk is not defined yet.
- **B4 `[new]` Add a customer who already owes money** from before the system (an opening debt).
  v1 only creates debt from an order. **Two ways to enter it, the person chooses:** (a) one total
  amount, or (b) item by item.
- **B5 `[changed]` Exchange one piece out of an order that has several.** v1's spec allows it;
  the owner reports it does not work as needed.
- **B6 `[changed]` The accounts are wrong in places, above all on exchanges and returns.** Needs
  concrete examples of a wrong figure before it can be specified.
- **B7** The owner said there is more to add ("وغيرها").

**Deferred by the owner**

- B1 (label style) and B3 (which fields are bulk-editable) are decided when work on those pages
  starts.
- B5 and B6 (exchange of one piece, wrong figures) get their real examples when the build starts.
