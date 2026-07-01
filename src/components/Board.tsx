/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { BoardSpace, SpaceType } from "../types";
import { 
  Rocket, 
  Code, 
  TrendingUp, 
  HelpCircle, 
  Atom, 
  Briefcase, 
  ShoppingBag, 
  Award, 
  Coffee 
} from "lucide-react";

// 24マスの外周順路にするためのグリッドマッピング (8x6)
export const getSpaceCoords = (id: number): { col: number; row: number } => {
  if (id >= 0 && id <= 7) return { col: id + 1, row: 1 };
  if (id >= 8 && id <= 12) return { col: 8, row: id - 7 + 1 };
  if (id >= 13 && id <= 19) return { col: 8 - (id - 12), row: 6 };
  if (id >= 20 && id <= 23) return { col: 1, row: 6 - (id - 19) };
  return { col: 1, row: 1 };
};

export const BOARD_SPACES: BoardSpace[] = [
  { id: 0, name: "START", type: "start", description: "成長への第一歩！通過するたびにゴールドが支給されます。", color: "from-emerald-600 to-teal-500" },
  { id: 1, name: "AI/プログラミング", type: "tech", description: "プログラミング、AI活用、基本アルゴリズムに関する知識マスの試練。", color: "from-blue-600/80 to-indigo-600/80" },
  { id: 2, name: "NISA/資産形成", type: "finance", description: "資産形成、NISA、インデックス投資に関するファイナンスの試練。", color: "from-amber-600/80 to-yellow-600/80" },
  { id: 3, name: "日常トラブル", type: "event", description: "仕事や日常で遭遇するイベントマス。思わぬハプニングが？", color: "from-purple-600/80 to-pink-600/80" },
  { id: 4, name: "論理思考/統計", type: "science", description: "ロジカルシンキングや確率・統計に関するサイエンス의試練。", color: "from-cyan-600/80 to-teal-600/80" },
  { id: 5, name: "マーケティング", type: "business", description: "集客、SNS戦略、ビジネスモデルに関するビジネスの試練。", color: "from-rose-600/80 to-orange-600/80" },
  { id: 6, name: "知恵の市場", type: "shop", description: "所持ゴールドを使って便利な学習・補助アイテムを購入できます。", color: "from-emerald-500/80 to-teal-500/80" },
  { id: 7, name: "システム設計", type: "tech", description: "インフラ、クラウド、データベース設計などシステム開発の試練。", color: "from-blue-600/80 to-indigo-600/80" },
  { id: 8, name: "ジュニア昇格試練", type: "promotion", description: "インターンから「ジュニア」へ昇格するための総合的な実務関門マス。", color: "from-violet-600 to-fuchsia-600" },
  { id: 9, name: "簿記/財務会計", type: "finance", description: "会社の損益計算書や貸借対照表、ビジネスファイナンスの試練。", color: "from-amber-600/80 to-yellow-600/80" },
  { id: 10, name: "ヘルスケア/睡眠", type: "science", description: "脳科学に基づいた睡眠、疲労回復、健康管理に関する試練。", color: "from-cyan-600/80 to-teal-600/80" },
  { id: 11, name: "キャリア面談", type: "event", description: "評価フィードバック！思わぬ成長ボーナス、あるいは停滞？", color: "from-purple-600/80 to-pink-600/80" },
  { id: 12, name: "マネジメント", type: "business", description: "チーム管理、アサインメント、動機づけに関するビジネスの試練。", color: "from-rose-600/80 to-orange-600/80" },
  { id: 13, name: "知恵の市場", type: "shop", description: "お助け本や補助アイテムを販売するマス。", color: "from-emerald-500/80 to-teal-500/80" },
  { id: 14, name: "データ解析/AI", type: "tech", description: "統計分析、機械学習、DXの推進に向けたテックの試練。", color: "from-blue-600/80 to-indigo-600/80" },
  { id: 15, name: "シニア昇格試練", type: "promotion", description: "ジュニアから「シニア」へ昇格するための複雑な状況判断関門マス。", color: "from-violet-600 to-fuchsia-600" },
  { id: 16, name: "マクロ経済/投資", type: "finance", description: "金利、インフレ、為替、世界の経済動向に関する深い試練。", color: "from-amber-600/80 to-yellow-600/80" },
  { id: 17, name: "科学的アプローチ", type: "science", description: "仮説検証、ファクトチェック、情報リテラシーのサイエンス試練。", color: "from-cyan-600/80 to-teal-600/80" },
  { id: 18, name: "システム障害", type: "event", description: "現場でのトラブル発生！ピンチをチャンスに変えられるか？", color: "from-purple-600/80 to-pink-600/80" },
  { id: 19, name: "起業/新規事業", type: "business", description: "事業計画、競合分析、バリュープロポジションに関するビジネス試練。", color: "from-rose-600/80 to-orange-600/80" },
  { id: 20, name: "知恵の市場", type: "shop", description: "アイテムショップ。さらに強力な学習アイテムを入手しよう。", color: "from-emerald-500/80 to-teal-500/80" },
  { id: 21, name: "セキュリティ", type: "tech", description: "暗号化、サイバー攻撃、コンプライアンスに関するテック試練。", color: "from-blue-600/80 to-indigo-600/80" },
  { id: 22, name: "グランドマスター試練", type: "promotion", description: "シニアから最高ランク「グランドマスター」へ到達するための究極の試練。", color: "from-amber-500 to-rose-500" },
  { id: 23, name: "休息とマインドフルネス", type: "rest", description: "静かに自分を見つめ直す。XPを少し獲得し、リフレッシュします。", color: "from-sky-600/80 to-indigo-500/80" }
];

interface BoardProps {
  playerPosition: number;
}

export default function Board({ playerPosition }: BoardProps) {
  const [selectedSpaceId, setSelectedSpaceId] = React.useState<number | null>(null);
  
  // マスのアイコンを返却
  const getSpaceIcon = (type: SpaceType, id: number) => {
    const size = "w-3.5 md:w-4 h-3.5 md:h-4";
    switch (type) {
      case "start": return <Rocket className={`${size} text-white`} />;
      case "tech": return <Code className={`${size} text-blue-300`} />;
      case "finance": return <TrendingUp className={`${size} text-amber-300`} />;
      case "science": return <Atom className={`${size} text-cyan-300`} />;
      case "business": return <Briefcase className={`${size} text-rose-300`} />;
      case "shop": return <ShoppingBag className={`${size} text-emerald-300`} />;
      case "event": return <HelpCircle className={`${size} text-purple-300`} />;
      case "promotion": return <Award className={`${size} text-fuchsia-300 animate-pulse`} />;
      case "rest": return <Coffee className={`${size} text-sky-300`} />;
    }
  };

  return (
    <div className="w-full max-w-full aspect-[8/5.4] max-h-[430px] lg:max-h-[48vh] bg-slate-900/80 border border-slate-800 rounded-xl p-1 md:p-1.5 shadow-2xl relative overflow-hidden flex flex-col justify-center">
      {/* 背景のサイバーグリッドライン */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30" />

      {/* 8x6のすごろくボードグリッド */}
      <div className="grid grid-cols-8 grid-rows-6 gap-0.5 w-full h-full mx-auto relative z-10">
        
        {/* 全24マスの描画 */}
        {BOARD_SPACES.map((space) => {
          const coords = getSpaceCoords(space.id);
          const isPlayerHere = playerPosition === space.id;

          return (
            <div
              key={space.id}
              id={`space-${space.id}`}
              style={{
                gridColumnStart: coords.col,
                gridRowStart: coords.row,
              }}
              onClick={() => setSelectedSpaceId(space.id)}
              className={`border border-slate-800/80 rounded-lg p-0.5 flex flex-col justify-between relative overflow-hidden group transition-all duration-300 bg-slate-950/90 hover:border-slate-700 min-h-0 cursor-pointer
                ${space.type === "start" ? "bg-gradient-to-br from-emerald-950/90 to-teal-900/90 border-emerald-500/30" : ""}
                ${space.type === "promotion" ? "bg-gradient-to-br from-violet-950/90 to-fuchsia-950/90 border-violet-500/30" : ""}
                ${isPlayerHere ? "shadow-[0_0_15px_rgba(16,185,129,0.3)] border-emerald-500/50" : ""}
              `}
            >
              {/* マスの種類ごとの上部ライン */}
              <div className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r ${space.color}`} />

              <div className="flex items-center justify-between w-full">
                <span className="text-[7px] font-mono text-slate-500 font-bold ml-0.5">
                  #{space.id}
                </span>
                <div className="p-0.5 rounded bg-slate-900/30">
                  {getSpaceIcon(space.type, space.id)}
                </div>
              </div>

              {/* マス名 */}
              <div className="mt-auto pb-0.5">
                <p className={`text-[7.5px] md:text-[8.5px] lg:text-[9.5px] font-bold leading-none line-clamp-1 transition-colors duration-200
                  ${isPlayerHere ? "text-emerald-400" : "text-slate-300 group-hover:text-white"}
                `}>
                  {space.name}
                </p>
              </div>

              {/* ホバー時の簡易説明ツールチップ */}
              <div className="absolute inset-0 bg-slate-950/95 p-1 flex flex-col justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20 rounded-lg border border-slate-700">
                <span className="text-[7px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">{space.name}</span>
                <p className="text-[7px] text-slate-300 leading-tight line-clamp-3">{space.description}</p>
                <span className="text-[6px] font-mono text-slate-500 text-right">タイプ: {space.type}</span>
              </div>
            </div>
          );
        })}

        {/* プレイヤーコマ (アニメーション移動) */}
        {(() => {
          const coords = getSpaceCoords(playerPosition);
          return (
            <motion.div
              id="player-token"
              style={{
                gridColumnStart: coords.col,
                gridRowStart: coords.row,
              }}
              layoutId="playerToken"
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 14,
              }}
              className="z-30 w-7 h-7 pointer-events-none self-center justify-self-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 p-0.5 shadow-[0_0_15px_rgba(16,185,129,0.5)] flex items-center justify-center border border-white"
            >
              <div className="w-full h-full bg-slate-900 rounded-[6px] flex items-center justify-center text-emerald-400">
                <Rocket className="w-3 h-3 animate-bounce" />
              </div>
            </motion.div>
          );
        })()}

        {/* 中央のゲーム状態表示・メッセージエリア */}
        <div className="col-start-2 col-end-8 row-start-2 row-end-6 flex flex-col items-center justify-center p-1.5 text-center relative z-20">
          <div className="absolute inset-0 bg-slate-950/90 rounded-xl backdrop-blur-sm border border-slate-800" />
          
          <div className="relative z-10 flex flex-col items-center justify-center w-full h-full p-1.5 text-left">
            {selectedSpaceId === null ? (
              <div className="flex flex-col items-center text-center">
                <h1 className="text-[10px] lg:text-xs font-black tracking-wider text-white mb-0.5">
                  クエストマップ
                </h1>
                <p className="text-[6px] lg:text-[7px] text-slate-400 leading-tight">
                  知のすごろく。AIが課す試練を乗り越え、昇進を目指そう！
                </p>
                <p className="text-[5px] lg:text-[6px] text-slate-500 mt-1">
                  ※各マスをクリックすると詳細が見られます
                </p>
              </div>
            ) : (
              <div className="flex flex-col justify-between h-full w-full">
                <div className="flex items-center justify-between border-b border-slate-800 pb-0.5 mb-0.5">
                  <div className="flex items-center gap-1">
                    <span className="p-0.5 bg-slate-800 rounded">
                      {getSpaceIcon(BOARD_SPACES[selectedSpaceId].type, selectedSpaceId)}
                    </span>
                    <span className="text-[8px] lg:text-[9px] font-bold text-white line-clamp-1">
                      #{selectedSpaceId} {BOARD_SPACES[selectedSpaceId].name}
                    </span>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSpaceId(null);
                    }}
                    className="text-[7px] text-slate-400 hover:text-white px-1 py-0.2 rounded bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    閉じる
                  </button>
                </div>
                
                <p className="text-[7px] lg:text-[8px] text-slate-300 leading-normal overflow-y-auto max-h-[35px] pr-0.5 scrollbar-thin scrollbar-thumb-slate-800">
                  {BOARD_SPACES[selectedSpaceId].description}
                </p>
                
                <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/50 mt-0.5">
                  <span className="text-[6px] font-mono text-slate-500 uppercase">
                    タイプ: {BOARD_SPACES[selectedSpaceId].type}
                  </span>
                  {playerPosition === selectedSpaceId && (
                    <span className="text-[6px] font-bold text-emerald-400 flex items-center gap-0.5">
                      <span className="w-0.5 h-0.5 rounded-full bg-emerald-400 animate-pulse" />
                      現在地
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
