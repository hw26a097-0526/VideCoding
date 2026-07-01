/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, useAnimation } from "motion/react";
import { Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from "lucide-react";
import { audio } from "./AudioEngine";

interface DiceProps {
  onRollComplete: (result: number) => void;
  disabled: boolean;
  fixedValue?: number; // アイテムによるダイス目固定
  compact?: boolean;
}

export default function Dice({ onRollComplete, disabled, fixedValue, compact }: DiceProps) {
  const [currentValue, setCurrentValue] = useState<number>(1);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const controls = useAnimation();

  const getDiceIcon = (val: number) => {
    const iconSize = compact ? "w-8 h-8" : "w-16 h-16";
    const className = `${iconSize} text-emerald-500`;
    switch (val) {
      case 1: return <Dice1 className={className} />;
      case 2: return <Dice2 className={className} />;
      case 3: return <Dice3 className={className} />;
      case 4: return <Dice4 className={className} />;
      case 5: return <Dice5 className={className} />;
      case 6: return <Dice6 className={className} />;
      default: return <Dice1 className={className} />;
    }
  };

  const roll = async () => {
    if (disabled || isRolling) return;
    setIsRolling(true);
    audio.playClick();

    // 12回ランダムに数字を切り替えるアニメーション
    let steps = 14;
    let interval = 60; // ms

    // 激しい回転アニメーションを起動
    controls.start({
      rotate: [0, 90, 180, 270, 360, 450, 540, 720],
      scale: [1, 1.2, 0.9, 1.1, 1],
      transition: { duration: 1.0, ease: "easeInOut" }
    });

    for (let i = 0; i < steps; i++) {
      await new Promise((resolve) => {
        setTimeout(() => {
          setCurrentValue(Math.floor(Math.random() * 6) + 1);
          audio.playDiceRoll();
          resolve(null);
        }, interval + i * 15); // 徐々に遅くする
      });
    }

    // 最終決定
    const finalResult = fixedValue ? fixedValue : (Math.floor(Math.random() * 6) + 1);
    setCurrentValue(finalResult);
    setIsRolling(false);
    onRollComplete(finalResult);
  };

  return (
    <div className={`flex flex-col items-center justify-center ${compact ? "gap-1" : "gap-3"}`}>
      <motion.button
        id="btn-roll-dice"
        onClick={roll}
        disabled={disabled || isRolling}
        animate={controls}
        whileHover={!disabled && !isRolling ? { scale: 1.05 } : {}}
        whileTap={!disabled && !isRolling ? { scale: 0.95 } : {}}
        className={`flex items-center justify-center bg-slate-800 border-2 shadow-xl transition-all duration-300 relative overflow-hidden group cursor-pointer
          ${compact 
            ? "w-14 h-14 rounded-xl border-emerald-500/40 hover:border-emerald-400" 
            : "w-28 h-28 rounded-2xl border-emerald-500/50 hover:border-emerald-400 hover:shadow-emerald-500/20 shadow-lg"
          }
          ${disabled || isRolling 
            ? "border-slate-700 opacity-60 cursor-not-allowed" 
            : ""
          }
        `}
      >
        {/* 背景グラデーション効果 */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* ダイスアイコン */}
        <div className="z-10 relative">
          {getDiceIcon(currentValue)}
        </div>

        {/* ロール中表示 */}
        {isRolling && (
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center">
            <span className={`${compact ? "text-[6px]" : "text-xs"} font-mono text-emerald-400 font-bold animate-pulse`}>ROLL</span>
          </div>
        )}
      </motion.button>

      {!compact && (
        <span className="text-xs font-mono text-slate-400">
          {fixedValue ? `📍目が [${fixedValue}] に固定中` : "クリックしてダイスを振る"}
        </span>
      )}
      {compact && fixedValue && (
        <span className="text-[6px] font-mono text-emerald-400 font-bold animate-pulse">
          固定中 [{fixedValue}]
        </span>
      )}
    </div>
  );
}
