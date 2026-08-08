import { ChampionSearch } from "@/components/ChampionSearch";
import { listChampions } from "@/lib/data";

export const dynamic = "force-dynamic";

export default function Home() {
  const champions = listChampions();

  if (champions.length === 0) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
        <h1 className="text-3xl font-semibold text-ink">HexMayhem</h1>
        <p className="mt-3 text-body">
          还没有本地英雄数据。请先运行：
        </p>
        <pre className="mt-4 rounded-[10px] border border-hairline bg-surface p-4 font-mono text-sm text-accent">
          npm run sync
        </pre>
        <p className="mt-3 text-sm text-mute">
          首次同步会拉取全部英雄的海克斯与出装缓存。
        </p>
      </main>
    );
  }

  return (
    <main className="flex-1">
      <ChampionSearch champions={champions} />
    </main>
  );
}
