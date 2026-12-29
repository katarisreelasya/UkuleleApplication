import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { strum } from '../sound'
import { BADGES, hasBadge, type Badge } from './badges'
import { Coin } from './RewardBar'
import { levelOf } from './rules'
import { FINISHES, ITEMS, owns, type Item, type Slot } from './shop'
import { buyItem, useItem, useRewards } from './store'

const SHELVES: { slot: Slot; title: string; about: string }[] = [
  { slot: 'finish', title: 'Ukulele finish', about: 'Changes the neck and head everywhere in the app.' },
  { slot: 'sound', title: 'String sound', about: 'Changes how the app’s own ukulele sounds. Listen before you unlock.' },
  { slot: 'outfit', title: 'Mascot outfit', about: 'Something for your ukulele to wear.' },
]

export function RewardsPage() {
  const rewards = useRewards((s) => s.rewards)
  const badges = BADGES.filter((b) => hasBadge(rewards, b)).length

  return (
    <main className="space-y-10">
      <section className="hero flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl p-6 text-white sm:p-8">
        <span className="rounded-3xl bg-panel p-4"><Mascot className="size-36" /></span>
        <div className="min-w-0 flex-1 basis-64">
          <LevelBar earned={rewards.earned} />
          <p className="mt-4 flex items-center gap-2 text-2xl font-bold tabular-nums">
            <Coin size={32} />{rewards.coins} {rewards.coins === 1 ? 'coin' : 'coins'} to spend
          </p>
          <p>Spending coins never lowers your level.</p>
        </div>
      </section>

      <div className="space-y-8">
        <h2 className="text-3xl font-bold">Shop</h2>
        {SHELVES.map(({ slot, title, about }) => (
          <section key={slot} aria-label={title}>
            <h3 className="text-xl font-bold">{title}</h3>
            <p className="mb-3 text-muted">{about}</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {ITEMS.filter((i) => i.slot === slot).map((item) => (
                <Shelf
                  key={item.id} item={item} owned={owns(rewards, item)} inUse={rewards.using[slot] === item.id} coins={rewards.coins}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section>
        <h2 className="text-3xl font-bold">Badges</h2>
        <p className="mb-4 text-muted">{badges} of {BADGES.length} earned</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {BADGES.map((b) => <Medal key={b.id} badge={b} have={Math.min(b.need, b.have(rewards))} />)}
        </ul>
      </section>
    </main>
  )
}

/** Level, and how far it is to the next. Takes its text colour from where it stands. */
export function LevelBar({ earned }: { earned: number }) {
  const { level, into, span } = levelOf(earned)
  return (
    <div>
      <p className="text-3xl font-bold">Level {level}</p>
      <div className="mt-2 h-4 max-w-md overflow-hidden rounded-full border border-white/30 bg-page" aria-hidden>
        <div className="h-full rounded-full bg-mauve transition-[width] duration-500" style={{ width: `${(into / span) * 100}%` }} />
      </div>
      <p className="mt-1 tabular-nums">Earn {span - into} more coins to reach level {level + 1}</p>
    </div>
  )
}

function Shelf({ item, owned, inUse, coins }: { item: Item; owned: boolean; inUse: boolean; coins: number }) {
  const short = item.price - coins
  return (
    <li className={`flex flex-col gap-3 rounded-2xl border-2 bg-panel p-3 text-center ${inUse ? 'border-brand' : 'border-line'}`}>
      <div className="grid h-28 place-items-center">
        {item.slot === 'finish' ? <NeckSample id={item.id} />
          : item.slot === 'outfit' ? <Mascot className="size-24" outfit={item.id} />
          : (
            <button className="button h-12 gap-2" aria-label={`Hear ${item.name}`} onClick={() => strum([0, 0, 0, 3], 0, 'D', 0.4, item.id)}>
              <Icon name="songs" className="size-5" />Hear it
            </button>
          )}
      </div>
      <h4 className="font-bold">{item.name}</h4>
      {inUse ? <p className="grid min-h-10 place-content-center font-semibold">✓ In use</p>
        : owned ? <button className="button" aria-label={`Use ${item.name}`} onClick={() => useItem(item)}>Use</button>
        : short > 0 ? (
          <p className="grid min-h-10 content-center text-sm leading-tight tabular-nums">
            <span className="flex items-center justify-center gap-1 text-base font-bold"><Coin />{item.price}</span>
            <span className="text-muted">{short} more to go</span>
          </p>
        ) : (
          <button
            className="button button-primary gap-1.5 px-2 tabular-nums" aria-label={`Unlock ${item.name} for ${item.price} coins`}
            onClick={() => buyItem(item)}
          >
            Unlock <Coin />{item.price}
          </button>
        )}
    </li>
  )
}

function NeckSample({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 150 90" className="h-24 w-full" style={FINISHES[id]} aria-hidden>
      <path d="M52 20L18 6L6 14L12 45L6 76L18 84L52 70Z" fill="var(--uke-head)" stroke="var(--color-ink)" strokeWidth={3} strokeLinejoin="round" />
      <rect x={52} y={18} width={98} height={54} fill="var(--uke-board)" />
      <path d="M56 33Q100 28 150 34M56 58Q100 63 150 56" fill="none" stroke="var(--uke-grain)" strokeWidth={1.5} />
      <path d="M85 18V72M115 18V72M143 18V72" stroke="var(--uke-fret)" strokeWidth={3} />
      <rect x={49} y={16} width={6} height={58} rx={2} fill="var(--uke-nut)" />
      <path d="M20 24L52 27H150M28 38L52 39H150M28 52L52 51H150M20 66L52 63H150" fill="none" stroke="#faf6fa" strokeWidth={1.6} />
      <g fill="var(--uke-shine)" stroke="var(--color-ink)" strokeWidth={2}>
        <circle cx={20} cy={24} r={4} /><circle cx={28} cy={38} r={4} /><circle cx={28} cy={52} r={4} /><circle cx={20} cy={66} r={4} />
      </g>
    </svg>
  )
}

function Medal({ badge, have }: { badge: Badge; have: number }) {
  const earned = have >= badge.need
  return (
    <li className={`flex items-center gap-3 rounded-2xl border-2 p-3 max-sm:flex-col max-sm:text-center ${earned ? 'border-mauve bg-panel' : 'border-line'}`}>
      <div className={`relative w-16 shrink-0 ${earned ? '' : 'opacity-45 grayscale'}`} aria-hidden>
        <svg viewBox="0 0 64 76" className="block">
          <path d="M18 44L10 74L23 68L32 76L41 68L54 74L46 44Z" fill="var(--color-brand)" />
          <circle cx={32} cy={30} r={29} fill="var(--color-mauve)" />
          <circle cx={32} cy={30} r={23} fill="var(--color-blush)" />
        </svg>
        <Icon name={badge.icon} className="absolute top-4 left-4.5 size-7 text-ink" />
      </div>
      <div className="min-w-0">
        <h3 className="leading-tight font-bold">{badge.name}</h3>
        <p className="text-sm text-muted">{badge.how}</p>
        <p className="text-sm font-semibold tabular-nums">{earned ? '✓ Earned' : `${have} of ${badge.need}`}</p>
      </div>
    </li>
  )
}
