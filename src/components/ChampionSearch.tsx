"use client";

import Image from "next/image";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import type { ChampionMeta } from "@/lib/types";
import { ChampionPanel } from "./ChampionPanel";

function tierText(tier: number) {
  return `T${Math.min(Math.max(tier + 1, 1), 5)}`;
}

export function ChampionSearch({ champions }: { champions: ChampionMeta[] }) {
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState(champions[0]?.key ?? "");
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const deferred = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q) return champions;
    return champions.filter(
      (c) =>
        c.name.includes(q) ||
        c.key.toLowerCase().includes(q) ||
        String(c.champion_id).includes(q),
    );
  }, [champions, deferred]);

  const selected =
    champions.find((c) => c.key === selectedKey) ?? champions[0] ?? null;

  function pick(key: string) {
    setSelectedKey(key);
    setQuery("");
    inputRef.current?.blur();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) pick(target.key);
    } else if (e.key === "Escape") {
      setQuery("");
      inputRef.current?.blur();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-8 px-6 pb-20 pt-10 md:px-10">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="corner-square" aria-hidden />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">
              HexMayhem
            </h1>
            <p className="mt-1 font-mono text-xs uppercase tracking-[0.22em] text-mute">
              ARAM · Mayhem 海克斯 / 装备参考
            </p>
          </div>
        </div>
      </header>

      <div className="relative">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          onKeyDown={onKeyDown}
          placeholder="搜索英雄 / 中文名 / 英文 key / id …"
          aria-label="搜索英雄"
          className="h-12 w-full rounded-[2px] border border-hairline bg-surface px-4 font-mono text-sm text-ink outline-none transition placeholder:text-mute focus:border-accent md:h-14 md:px-5 md:text-base"
          autoFocus
        />
        {focused && query && filtered.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-[60vh] overflow-auto rounded-[2px] border border-hairline bg-card">
            {filtered.map((c, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={c.key}
                  type="button"
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(c.key)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left transition ${
                    active ? "bg-accent/15" : "hover:bg-elevated"
                  }`}
                >
                  <Image
                    src={c.image_url}
                    alt={c.name}
                    width={40}
                    height={40}
                    className="rounded-[2px] bg-black"
                    unoptimized
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">
                      {c.name}
                    </div>
                    <div className="font-mono text-xs text-mute">
                      {c.key} · {c.champion_id}
                    </div>
                  </div>
                  <span className="rounded-[2px] bg-elevated px-2 py-0.5 font-mono text-xs text-body">
                    {tierText(c.tier)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-4 border-b border-hairline pb-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-mute">
          选择英雄
        </span>
        <span className="h-px flex-1 bg-hairline" />
      </div>

      <section className="min-h-[520px]">
        {selected ? (
          <ChampionPanel key={selected.key} champion={selected} />
        ) : (
          <div className="flex h-full min-h-[360px] items-center justify-center rounded-[2px] border border-dashed border-hairline text-mute">
            搜索并选择一个英雄查看海克斯与装备推荐
          </div>
        )}
      </section>
    </div>
  );
}
