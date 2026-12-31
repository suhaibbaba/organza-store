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

**Open questions for page 1**

- **Q1.** Unlocking with a passkey from the lock screen (1.18) is new. What happens on a device
  where that person has not added a passkey?
- **Q2.** Not designed yet: choosing a passcode for the first time, and choosing a password from
  the emailed link.
- **Q3.** Should the lock screens also carry the language dropdown?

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
- **2.11 `[changed]`** Quantity field: one white pill, **28px tall, number at 16px**, minus on one
  side and plus on the other. **Minus is always shown and is disabled at 1.** Plus is disabled
  when the quantity reaches the stock.
- **2.12 `[changed]`** The button that empties the cart is labelled **"حذف الكل"**, on phone and
  tablet.
- **2.13 `[kept]`** "إتمام البيع" is the only solid teal button in the cart.
- **2.14 `[changed]`** Under it are two buttons only: واتساب and دين. There is no separate gift
  button (see 2.17).
- **2.15 `[kept]`** A row to pick the customer, and a row labelled "خصم أو هدية".

**Discount or gift**

- **2.16 `[kept]`** A discount applies to the whole order or to one piece, as a percentage or a
  fixed amount. A percentage is rounded up to a whole shekel. The screen shows the price, the
  discount, and the price after it.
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

**Open questions for page 2**

- **Q4.** Who may give a gift: Admin and Manager only, as in v1, or the Employee too?
- **Q5.** Is a gifted piece reported as a gift (as in v1) or as a 100% discount?
- **Q6.** Not designed yet: variant picker (size, colour), the payment step after "إتمام البيع",
  quick sell, selling on credit, what is under المزيد, and the tablet versions of discount,
  customer and WhatsApp order.
- **Q7.** The 34px-and-smaller quantity buttons are below the app's 44px touch size. Keep the look
  and enlarge only the tap area?

---

## Backlog (asked for, no design yet)

- **B1 `[changed]` Barcode printing in a distinctive style.** What "distinctive" means is not
  defined yet: the label's look, or the way it is printed.
- **B2 `[new]` Search by image**, and every search field in the app searching by name, barcode
  and image. Needs an image-recognition model running on the shop's own server (no paid outside
  services).
- **B3 `[new]` Bulk edit of products.** Which fields are editable in bulk is not defined yet.
- **B4 `[new]` Add a customer who already owes money** from before the system (an opening debt).
  v1 only creates debt from an order.
- **B5 `[changed]` Exchange one piece out of an order that has several.** v1's spec allows it;
  the owner reports it does not work as needed.
- **B6 `[changed]` The accounts are wrong in places, above all on exchanges and returns.** Needs
  concrete examples of a wrong figure before it can be specified.
- **B7** The owner said there is more to add ("وغيرها").

**Open questions for the backlog**

- **Q8.** B1: what does the label need to show, and what makes it distinctive?
- **Q9.** B3: which fields — price, category, visibility, stock, discount?
- **Q10.** B4: one opening amount per customer, or a list of what they took?
- **Q11.** B5 and B6: one or two real cases where the figure came out wrong.
