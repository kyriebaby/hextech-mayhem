"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import type {
  AugmentGroup,
  AugmentStat,
  ChampionBundle,
  ChampionMeta,
} from "@/lib/types";

const TIER_STYLE: Record<
  AugmentGroup["rarityLabel"],
  { color: string; bg: string }
> = {
  白银: { color: "var(--tier-silver)", bg: "rgba(192,199,209,0.10)" },
  黄金: { color: "var(--tier-gold)", bg: "rgba(255,197,51,0.10)" },
  棱彩: { color: "var(--tier-prism)", bg: "rgba(212,140,255,0.10)" },
  未知: { color: "var(--mute)", bg: "rgba(255,255,255,0.04)" },
};

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function SectionHeader({ index, title }: { index: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="corner-square" aria-hidden />
      <span className="font-mono text-xs text-accent">{index}</span>
      <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
      <span className="h-px flex-1 bg-hairline" />
    </div>
  );
}

function AugmentRow({
  augment,
  rank,
  tierLabel,
}: {
  augment: AugmentStat;
  rank: number;
  tierLabel?: AugmentGroup["rarityLabel"];
}) {
  const [expanded, setExpanded] = useState(false);
  const desc = augment.desc ? augment.desc.replace(/<[^>]+>/g, "") : "";
  const style = tierLabel ? TIER_STYLE[tierLabel] : null;

  return (
    <li className="grid grid-cols-[36px_56px_minmax(0,1fr)_auto_auto] items-center gap-4 border-b border-hairline px-1 py-3 transition hover:bg-elevated">
      <span className="font-mono text-sm text-mute">
        {String(rank).padStart(2, "0")}
      </span>
      {augment.icon ? (
        <Image
          src={augment.icon}
          alt={augment.name ?? String(augment.id)}
          width={56}
          height={56}
          className="rounded-[2px] bg-black"
          unoptimized
        />
      ) : (
        <div className="h-14 w-14 bg-elevated" />
      )}
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left"
          aria-expanded={expanded}
        >
          {style && (
            <span
              className="rounded-[2px] px-2 py-0.5 text-xs font-bold"
              style={{ color: style.color, background: style.bg }}
            >
              {tierLabel}
            </span>
          )}
          <span className="truncate text-base font-semibold text-ink">
            {augment.name ?? `Augment #${augment.id}`}
          </span>
          {desc && (
            <span
              className={`text-xs transition-transform ${expanded ? "rotate-90" : ""}`}
              aria-hidden
            >
              ▶
            </span>
          )}
        </button>
        {expanded && desc && (
          <p className="mt-2 max-w-[560px] text-sm leading-relaxed text-body">
            {desc}
          </p>
        )}
      </div>
      <div className="text-right">
        <div className="font-mono text-base text-good">{pct(augment.win_rate)}</div>
        <div className="font-mono text-[10px] uppercase text-mute">胜率</div>
      </div>
      <div className="w-24 text-right">
        <div className="font-mono text-base text-body">{pct(augment.pick_rate)}</div>
        <div className="font-mono text-[10px] uppercase text-mute">选取</div>
      </div>
    </li>
  );
}

export function ChampionPanel({ champion }: { champion: ChampionMeta }) {
  const [bundle, setBundle] = useState<ChampionBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<"综合" | AugmentGroup["rarityLabel"]>(
    "综合",
  );

  useEffect(() => {
    let alive = true;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/champions/${champion.key}`);
        if (!res.ok) throw new Error(`加载失败 (${res.status})`);
        const data = (await res.json()) as ChampionBundle;
        if (alive) setBundle(data);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "加载失败");
      }
    });
    return () => {
      alive = false;
    };
  }, [champion.key]);

  const allAugments = useMemo(() => {
    if (!bundle) return [];
    return bundle.augmentGroups
      .flatMap((g) =>
        g.augments.map((a) => ({ ...a, rarityLabel: g.rarityLabel })),
      )
      .sort((a, b) => b.win_rate - a.win_rate);
  }, [bundle]);

  const groups = useMemo(() => {
    if (!bundle) return [];
    return bundle.augmentGroups.filter((g) => g.rarityLabel === filter);
  }, [bundle, filter]);

  return (
    <div className="animate-rise">
      {/* Champion header */}
      <div className="flex flex-wrap items-center gap-5 border-b border-hairline pb-6">
        <Image
          src={champion.image_url}
          alt={champion.name}
          width={96}
          height={96}
          className="rounded-[2px] bg-black"
          unoptimized
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
            {champion.name}
          </h2>
          <p className="mt-1 font-mono text-sm text-mute">
            {champion.key} · #{champion.rank}
          </p>
        </div>
        {pending && (
          <span className="rounded-[2px] bg-accent px-2 py-1 font-mono text-xs text-black">
            加载中
          </span>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-[2px] border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      {!bundle && !error && (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse bg-elevated" />
          ))}
        </div>
      )}

      {bundle && (
        <div className="mt-8 space-y-12">
          {/* Items first — primary focus */}
          <section>
            <SectionHeader index="01" title="出装优先级" />
            <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
              {bundle.items.map((item, idx) => (
                <li
                  key={item.id}
                  className="group flex flex-col rounded-[2px] border border-hairline bg-surface p-3 transition hover:border-accent"
                >
                  <span className="font-mono text-[11px] text-mute">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <Image
                    src={item.image_url}
                    alt={item.name}
                    width={48}
                    height={48}
                    className="mt-2 self-start rounded-[2px] bg-black"
                    unoptimized
                  />
                  <span className="mt-2 truncate text-xs font-semibold text-ink">
                    {item.name}
                  </span>
                </li>
              ))}
            </ul>
            {bundle.items.length === 0 && (
              <p className="mt-4 text-sm text-mute">暂无出装数据。</p>
            )}
          </section>

          {/* Augments second */}
          <section>
            <SectionHeader index="02" title="海克斯强化" />
            <div className="mt-5 flex flex-wrap gap-2">
              {(["综合", "白银", "黄金", "棱彩"] as const).map((label) => {
                const active = filter === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setFilter(label)}
                    className={`rounded-[2px] px-3 py-1.5 font-mono text-xs uppercase tracking-[0.08em] transition ${
                      active
                        ? "bg-accent text-black"
                        : "border border-hairline bg-surface text-body hover:border-accent hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-8">
              {filter === "综合" ? (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="font-mono text-[11px] text-mute">
                      全部稀有度 · 按胜率降序
                    </span>
                  </div>
                  <ul className="grid grid-cols-2 gap-x-8 gap-y-3 border-t border-hairline">
                    {allAugments.map((a, idx) => (
                      <AugmentRow
                        key={`all-${a.id}`}
                        augment={a}
                        rank={idx + 1}
                        tierLabel={a.rarityLabel}
                      />
                    ))}
                  </ul>
                </div>
              ) : (
                groups.map((group) => {
                const style = TIER_STYLE[group.rarityLabel];
                return (
                  <div key={group.rarity}>
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className="rounded-[2px] px-2 py-0.5 text-xs font-bold"
                        style={{ color: style.color, background: style.bg }}
                      >
                        {group.rarityLabel}
                      </span>
                      <span className="font-mono text-[11px] text-mute">
                        top {group.augments.length}
                      </span>
                    </div>
                    <ul className="grid grid-cols-2 gap-x-8 gap-y-3 border-t border-hairline">
                      {group.augments.map((a, idx) => (
                        <AugmentRow
                          key={`${group.rarity}-${a.id}`}
                          augment={a}
                          rank={idx + 1}
                        />
                      ))}
                    </ul>
                  </div>
                );
              }))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
