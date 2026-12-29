# UkeSync Premium: what real payments need

Written 30 December 2026. This is a plan only; nothing in it has been built. Fees and rules were looked up that day and can change. It is not legal or tax advice.

## In short

1. **Selling is possible without a company.** Razorpay accepts individuals in India, using a PAN and a bank account.
2. **Payments are the smaller part of the work.** UkeSync runs on one computer for one person. It must first become a website with accounts.
3. **One part cannot be used in a paid app as it is.** Demucs, the model that separates the singer from the instruments, is for research only, according to its author. Solve this before charging anyone.
4. **Start small:** sell one thing, Courses 4 to 6, for a single payment. Leave monthly payments for later.

## Settle first: may each part be used in a paid app?

| Part | Where it stands | What to do |
|---|---|---|
| **Demucs model** (songs with singing or a band) | The code is free to use, but the author has said the trained model is [not covered by that licence](https://github.com/facebookresearch/demucs/issues/327) and is [for research](https://github.com/facebookresearch/demucs/issues/508). Its page on Hugging Face now says "MIT", and [people are asking there](https://huggingface.co/adefossez/HTDemucs/discussions/1) whether that is a mistake. | Get written permission, find another model with a clear licence, or leave it out of the online version. Without it, chords and tab for songs with singing will be less accurate. |
| **Film songs** (names and chords) | The app holds no lyrics, melodies or recordings of them. Whether chord charts with film names may be part of a paid app is a question for a lawyer. | Ask before launch. Keeping them free does not by itself settle it. |
| **Songs people upload** | On your own computer this is private. On a website, you would be storing other people's copyrighted music. | Keep each song private to its owner, delete the audio after analysis or on request, and have terms and a way to report problems. |
| **Pictures and the voice** | Course pictures came from the mock-ups you gave me. The voice is recorded from Windows. | Confirm that you own or may sell with the pictures, and check Microsoft's terms for the voice, or replace both. |
| **Everything else** | Not fully checked. A quick look at the Python parts found no other obvious problem, but some state no licence. | Do a full licence check before launch. |

## What to sell

| Option | For | Against |
|---|---|---|
| **One payment for Courses 4 to 6** (recommended) | Simplest to build, explain and refund. Works with any UPI app. | You are paid once per person. |
| Monthly Premium | Steady income. | Needs renewals, failed payments, cancelling, and enough new content each month. |
| Selling coins | Fits the coins already there. | Makes earned coins feel less worthwhile, and children may overspend. I advise against it. |

Keep the coin route too, as you asked: learners can earn a course or buy it. Courses 1 to 3, the tuner, chords and practice stay free.

## Who takes the payment

| | Razorpay | Paddle | Dodo Payments |
|---|---|---|---|
| Fee | [2%, plus 18% GST on the fee](https://razorpay.com/pricing/) | [5% + 50¢](https://www.paddle.com/pricing) | [4% + 15¢ for India](https://dodopayments.com/pricing), more for sales abroad |
| UPI | Yes | Not confirmed on the pages I read | Yes |
| Individuals in India | [Yes](https://razorpay.com/docs/payments/business-types-kyc-documents.md) | [India is supported](https://www.paddle.com/help/start/intro-to-paddle/which-countries-are-supported-by-paddle); individuals not confirmed | Not stated |
| Sales tax | You handle it | They are the seller and handle it | They are the seller and handle it |

**Recommended: Razorpay**, if most learners are in India. If many are abroad, look at Paddle or Dodo, because they deal with each country's sales tax.

Two to leave out:

- **Stripe:** new accounts in India are [by invitation only](https://support.stripe.com/questions/stripe-accounts-are-invite-only-in-india).
- **Lemon Squeezy:** it takes no new sellers and [closes on 31 March 2027](https://www.lemonsqueezy.com/blog/saying-goodbye-to-lemon-squeezy).

### What you would keep, with example prices

| Sale through Razorpay | Fee | GST on the fee | You keep, before your own taxes |
|---|---|---|---|
| ₹499 once | ₹9.98 | ₹1.80 | **₹487.22** |
| ₹99 a month by card (2% + 0.9%) | ₹2.87 | ₹0.52 | **₹95.61** |

The prices are only examples. Razorpay does not publish its fee for monthly UPI payments; you have to ask.

## What must be built

Today, progress is one record shared by everyone who opens the app, and coins are counted in the browser. Anyone who knows how could give themselves coins or a course. That is fine for one person, but not once courses cost money.

1. **Accounts.** Sign in with an email link or Google, so there are no passwords to store. Each person gets their own progress, coins and songs. Your present progress moves into your account.
2. **A server on the internet.** A web address, HTTPS (also required for the microphone), a stronger database, backups, and limits on uploads. Analysing songs needs a powerful computer, so this is likely the largest running cost. Measure one real song before setting a price.
3. **Coins and locks on the server.** The server decides what is earned and what is open.
4. **Paying.**
   - The Unlock button offers "300 coins" or "Buy".
   - The server creates the order, and Razorpay's own window takes the payment. UkeSync never sees card or UPI details.
   - The course opens only after the server has checked Razorpay's signed message, even if the browser was closed.
   - The same message arriving twice must not count twice, and a refund closes the course again.
5. **Pages people expect.** Prices, terms, privacy, refunds, contact, and a receipt by email. Razorpay may ask for these; I did not find its full list.
6. **Testing.** Use Razorpay's test mode for a payment that succeeds, one that fails, one left halfway, and a refund.

If you add monthly payments later, India's rules require the person to [approve the mandate once and be told at least 24 hours before each charge](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13374). Payments up to ₹15,000 then need no OTP each time.

If UkeSync becomes a phone app, Google Play has its own rules and fees for selling courses. They were not settled in what I read, so check them then.

## Order of work

| Step | Result | Go on only when |
|---|---|---|
| 1. Settle the parts above | You know what may be sold | The Demucs question has an answer |
| 2. Accounts, and coins on the server | Several people can use it separately | Your own progress has moved safely |
| 3. Put it online, free | Real learners try it | You know what one song costs to analyse |
| 4. Payments in test mode | Buying and refunding work with pretend money | Every case above passes |
| 5. Go live with one course pack | First real sale | You have bought and refunded it yourself |

## What only you can do

- Choose what to sell and the price.
- Open the Razorpay account. As an individual you need your PAN, bank account number and IFSC, and proof of address such as Aadhaar. Enter these on Razorpay's site yourself, and never paste them, or your secret keys, into a chat.
- Ask an accountant about income tax and when you must register for GST.
- Ask a lawyer about the film songs, uploaded music, and India's privacy law. Learners under 18 may need a parent's permission. I have not researched these.

## Not certain yet

- One of Razorpay's articles seems to mention a new charge on UPI payments above ₹2,000. Its pricing page says there is none. Ask them.
- Razorpay advertises 90 days without its fee for new sellers. I have not read the terms.
- I have not looked up server prices.
