# Medicine Calculator

Add up a pharmacy bill on your phone, with a separate discount for each medicine.

Medicine Calculator is a small, mobile-first web app for the pharmacy counter. You enter each medicine's price,
quantity and discount, and it shows what every medicine comes to and what the whole bill costs. The interface is in
English and amounts are in Bangladeshi taka (৳). Everything runs in the browser: there is no sign-up, no backend, and
nothing to install on the phone.

## The problem it solves

A pharmacy bill is rarely a single item, and the discount is not always the same for every item on it. One medicine
may get 10% off while another gets none. On a phone calculator, that means multiplying, taking a percentage off and
keeping a running total by hand, one line at a time. It is easy to lose your place, apply one rate to the whole bill or
miss an item, and there is nothing on screen to check the answer against.

Medicine Calculator does the arithmetic and shows its working:

- **Each medicine has its own discount**, so a bill that mixes rates still adds up correctly.
- **Every line is shown in full**: price × quantity, the discount, and the amount after it. A bill can be checked line
  by line.
- **Totals are exact to the paisa.** Amounts are calculated in whole paisa rather than floating point, so
  _before discount − discount_ always equals _to pay_.
- **Nothing is left out by accident.** A medicine that has been started but has no price yet is flagged, and the total
  reads "2 of 3 priced" until it has one.
- **It is made for a phone at the counter**: large fields, the number keypad, the total always in view, and a list that
  is still there if the phone reloads the page while you pay.

## Features

- **One medicine open at a time.** The one you are working on shows its fields; the rest fold into compact rows with
  their price × quantity, discount and total, so a long bill stays easy to scan.
- **The total stays in view**: pinned to the top of the screen on phones, beside the list on wider screens.
- **Sensible defaults.** A new medicine starts on the previous one's discount, since most items on a bill usually share
  a rate. Names are optional; unnamed medicines are listed as "Medicine 1", "Medicine 2" and so on.
- **Typing is checked as you go.** An edit that cannot be a valid amount is refused, with a note saying why, such as
  "Prices go to 2 decimal places".
- **Bangla digits and pasted prices.** Digits typed on Bangla, Hindi, Arabic or Persian keyboards are understood, as
  are pasted amounts like `৳ 1,250.50`. Either `.` or `,` works as the decimal mark.
- **Your device's number format.** Amounts are always in taka, written the way the phone is set up: `3,37,500.50৳`
  on a phone set to Bangla, `৳337,500.50` on one set to US English.
- **Undo.** Removing a medicine or clearing the list can be undone for 7 seconds.
- **Saved as you type**, on the device. A saved list reopens with every medicine folded, as an overview.
- **Keyboard-friendly.** Enter moves from price to quantity to the next medicine, and ↑ / ↓ change the quantity.
- **Light and dark themes** that follow the system setting.
- **Accessible**: labelled fields, screen-reader announcements for notes and the undo notice, visible focus, touch
  targets of at least 44 px, and no sliding animations when the system is set to reduce motion.
- **Private.** No accounts, no backend, no analytics. The list is kept in the browser's storage on that device and goes
  nowhere else.

## Using the calculator

1. **Type the price per unit**: the price of one strip, bottle or tube. The first medicine is already open. Giving it a
   name, such as _Napa_, is optional.
2. **Set the quantity.** Type it, tap **−** or **+**, or press ↑ / ↓.
3. **Choose the discount** for this medicine, from 0% to 10%.
4. **Go on to the next medicine** with **Add medicine**, or press Enter in the quantity field. The cursor lands in the
   new medicine's price, and the discount carries over from the one before.
5. **Read the total** at the top of the screen: **To pay**, with **Before discount** and **Discount** underneath.

Tap any medicine in the list to open it and make changes. **Remove** takes the open medicine off the bill, and
**Clear all** starts a new one. Either can be undone for 7 seconds from the notice that appears. The list stays on the
device, so you can close the tab and pick up where you left off.

### Keyboard

| Key   | In       | What it does                                                                                       |
| ----- | -------- | -------------------------------------------------------------------------------------------------- |
| Enter | Name     | Moves to the price                                                                                 |
| Enter | Price    | Moves to the quantity                                                                              |
| Enter | Quantity | Opens the next medicine, adding one after the last. Goes back to the price if there isn't one yet. |
| ↑ / ↓ | Quantity | Adds or takes away one                                                                             |

On a phone, the keyboard's **Next** and **Go** keys work the same way.

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) **22.18 or newer**. Vite 8 itself runs on 20.19 or 22.12 and later, but the tests
  need a Node that runs TypeScript files directly, which it does by default from 22.18.
- [pnpm](https://pnpm.io/), which the project is set up with. Install it with `npm install -g pnpm` if you don't have
  it. npm works too; see below.

### Install and run

```bash
git clone https://github.com/mehediislamripon/medicine-calculator.git
cd medicine-calculator
pnpm install
pnpm dev
```

Then open the address Vite prints, normally <http://localhost:5173>. Changes to the code show up in the browser
straight away.

**On a phone:** start the server with `pnpm dev --host`, then open the _Network_ address it prints on a phone connected
to the same Wi-Fi.

**With npm:** run `npm install`, then `npm run dev`. The repository includes a `package-lock.json` as well.

### Scripts

| Command          | What it does                                                          |
| ---------------- | --------------------------------------------------------------------- |
| `pnpm dev`       | Starts the development server with hot reload                         |
| `pnpm test`      | Runs the unit tests                                                   |
| `pnpm typecheck` | Type-checks the app, the tests and the Vite config                    |
| `pnpm build`     | Type-checks, then builds the production site into `dist/`             |
| `pnpm preview`   | Serves the last build from `dist/`, normally at http://localhost:4173 |

With npm, use `npm run <name>`, or `npm test`.

## Deploying

`pnpm build` turns the app into a static site in `dist/`: one HTML page with its script, styles, fonts and icon. There
is no server code, no environment variables and no client-side routing, so `dist/` can be uploaded as it is to any
static host, such as GitHub Pages, Netlify, Cloudflare Pages or an ordinary web server.

Asset paths are relative (`base: './'` in [vite.config.ts](vite.config.ts)), so the same build works at the root of a
domain or from a sub-folder such as `example.com/tools/medicine-calculator/`.

## How it works

### The arithmetic

Prices are typed as text and converted straight to whole paisa (৳1 = 100 paisa), so `19.99` becomes `1999` without
passing through floating point. Each medicine is then worked out on its own:

```text
before discount = price per unit × quantity
discount        = before discount × rate, rounded half up to the nearest paisa
after discount  = before discount − discount
```

The bill's three totals are the sums of those lines. Each line is rounded once, before anything is added up, so the
totals always agree with the lines and _before discount − discount_ always equals _to pay_. For example:

| Medicine | Price per unit | Qty | Rate | Before discount |    Discount | After discount |
| -------- | -------------: | --: | ---: | --------------: | ----------: | -------------: |
| A        |        ৳120.00 |   3 |  10% |         ৳360.00 |     −৳36.00 |        ৳324.00 |
| B        |         ৳45.00 |   2 |   5% |          ৳90.00 |      −৳4.50 |         ৳85.50 |
| C        |        ৳250.75 |   1 |   0% |         ৳250.75 |       ৳0.00 |        ৳250.75 |
| **Bill** |                |     |      |     **৳700.75** | **−৳40.50** |    **৳660.25** |

The field limits, a price up to ৳9,999,999.99 and a quantity up to 9,999, keep each line's amounts well inside the
range where JavaScript's integer arithmetic is exact.

### Checking what is typed

`editPrice` and `editQuantity` in [src/lib/money.ts](src/lib/money.ts) decide what a field holds after each keystroke
or paste. An edit that could not be part of a valid value is refused: the field keeps its previous text, and a note
under it says why. Along the way they:

- turn Bangla, Devanagari, Arabic and Persian digits into 0–9;
- drop currency signs and spaces from pasted amounts, and recognise thousands separators, so `1,250.50` and `1.250,50`
  both become `1250.50`;
- accept `.` or `,` as the decimal mark, since phone keypads differ on which they offer, and settle an ambiguous
  `1,250` by the device's own decimal mark.

### Formatting

`createMoney` in [src/lib/currency.ts](src/lib/currency.ts) builds a formatter with `Intl.NumberFormat`, with the
currency fixed to BDT. Digit grouping, the decimal mark and the position of the ৳ sign follow the device's locale. The
digits themselves stay 0–9, to match what is typed into the fields.

### State

The whole bill lives in [src/bill.ts](src/bill.ts): the medicines, which one is open, and what can be undone. Every
change is an action handled by `billReducer`: `edit`, `toggle`, `add`, `advance`, `remove`, `clear`, `undo` and
`dismissUndo`. The module has no React or DOM code, so the tests drive it directly. The components render that state
and dispatch actions, and [src/App.tsx](src/App.tsx) handles focus, so the phone keyboard comes up in the right field
as you move from one medicine to the next.

### Saving

After every change the list is written to `localStorage` under the key `medicine-calculator.v1`. Saved data is not
trusted when it is read back: each value is checked with the same rules as typing, and anything invalid is reset or
dropped. If storage is blocked or full, the calculator still works; it just won't remember the list.

## Project structure

```text
medicine-calculator/
├── index.html                 Page shell: mobile viewport, theme colours, description
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx               Entry point: loads the font and styles, mounts the app
│   ├── App.tsx                Page layout; connects the bill state to the components
│   ├── bill.ts                Bill state and the reducer that changes it
│   ├── bill.test.ts
│   ├── index.css              Tailwind theme: colours (light and dark), type sizes, animations
│   ├── components/
│   │   ├── MedicineRow.tsx    One medicine: a folded row, or the open card with its fields
│   │   ├── Summary.tsx        The pinned "To pay" panel
│   │   ├── BillLine.tsx       A label and an amount joined by a dotted leader
│   │   ├── UndoNotice.tsx     The notice with the Undo button
│   │   ├── Credit.tsx         Developer credit pinned to the foot of the screen
│   │   └── Icons.tsx          The capsule logo and the LinkedIn icon
│   └── lib/
│       ├── money.ts           Input rules and paisa arithmetic
│       ├── money.test.ts
│       ├── currency.ts        Taka formatting for the device's locale
│       ├── currency.test.ts
│       └── storage.ts         Saving and loading the list
├── vite.config.ts             Vite with the React and Tailwind plugins
├── tsconfig.json              Points to the two projects below
├── tsconfig.app.json          Browser code, as Vite bundles it
└── tsconfig.node.json         Code Node runs: the tests and the Vite config
```

## Tech stack

- [React 19](https://react.dev/) and [TypeScript 7](https://www.typescriptlang.org/), in strict mode
- [Vite 8](https://vite.dev/) for the development server and the build
- [Tailwind CSS 4](https://tailwindcss.com/), with colours, type sizes and animations defined as theme tokens in
  `src/index.css`
- [Lucide](https://lucide.dev/) icons
- [Archivo Narrow](https://fontsource.org/fonts/archivo-narrow), bundled with the app through Fontsource, so no
  requests go to a font service
- Node's built-in [test runner](https://nodejs.org/api/test.html), so there is no test framework to install

## Customising

| To change           | Edit                                                               | Currently                                                                     |
| ------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Currency            | `CURRENCY` in `src/lib/currency.ts`                                | `BDT`. The arithmetic assumes 100 sub-units, so pick a two-decimal currency.  |
| Discount choices    | `DISCOUNT_OPTIONS` in `src/lib/money.ts`                           | 0–10%, in steps of 1%                                                         |
| Largest price       | `MAX_PRICE_DIGITS` in `src/lib/money.ts`                           | 7 digits before the decimal mark                                              |
| Largest quantity    | `MAX_QUANTITY` in `src/lib/money.ts`                               | 9,999                                                                         |
| Name length         | `NAME_LIMIT` in `src/bill.ts`                                      | 40 characters                                                                 |
| How long Undo stays | `VISIBLE_FOR_MS` in `src/components/UndoNotice.tsx`                | 7 seconds                                                                     |
| Colours and type    | The `@theme` block in `src/index.css`, with dark mode further down | A pharmacy cash memo: grey print, ballpoint-blue entries, a highlighter total |

Some of these values are checked by the tests, so update the tests to match.

## Development notes

- **The tests are TypeScript that Node runs as it is.** `pnpm test` runs `node --test`, and Node strips the types
  itself: there is no compile step and no test framework. That only works while the code the tests import (`bill.ts`,
  `lib/money.ts` and `lib/currency.ts`) uses erasable TypeScript only (no `enum`, `namespace` or parameter
  properties), writes each import with its `.ts` extension, and stays free of browser APIs and JSX. `pnpm typecheck`
  catches most slips.
- **There are two TypeScript projects.** `tsconfig.app.json` covers the browser code that Vite bundles, and
  `tsconfig.node.json` covers the tests and the Vite config. `pnpm typecheck` (`tsc -b`) checks both, and `pnpm build`
  runs it first.
- **Formatting is by hand.** No formatter is set up, so match the existing style: no semicolons, single quotes,
  trailing commas, and lines up to about 120 characters.
- **Before committing**, run `pnpm test` and `pnpm build`.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari, on phones and desktops. Tailwind CSS 4 sets the minimum: Safari
16.4, Chrome 111 and Firefox 128.

## Author

Built by **Mehedi Islam Ripon**, software engineer.
[LinkedIn](https://www.linkedin.com/in/mehediislamripon) · [Portfolio](https://mehediislamripon.is-a.dev/)
