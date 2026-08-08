export type ChampionMeta = {
  key: string;
  name: string;
  image_url: string;
  champion_id: number;
  id: number;
  tier: number;
  rank: number;
};

export type AugmentStat = {
  id: number;
  win: number;
  play: number;
  pick_rate: number;
  win_rate: number;
  name?: string;
  key?: string;
  icon?: string;
  rarity?: number;
  desc?: string;
};

export type AugmentGroup = {
  rarity: number;
  rarityLabel: "白银" | "黄金" | "棱彩" | "未知";
  augments: AugmentStat[];
};

export type ItemStat = {
  id: number;
  name: string;
  image_url: string;
  win_rate?: number;
  pick_rate?: number;
  play?: number;
  tier?: number;
};

export type ChampionBundle = {
  champion: ChampionMeta;
  patch?: string;
  updatedAt: string;
  augmentGroups: AugmentGroup[];
  items: ItemStat[];
  source: "op.gg";
};
