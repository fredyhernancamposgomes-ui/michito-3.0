import React from 'react';
import { getItemDef } from '../game/gameData';
import { getItemCatalogInfo } from '../game/itemCatalog';
import { getItemTierStyle, ItemIcon } from './GameArtIcons';

export interface TooltipRecipeMeta {
  cost: Record<string, number>;
  inventory: Record<string, number>;
  requiresBench?: boolean;
  hasBench?: boolean;
  requiresApothecary?: boolean;
  hasApothecary?: boolean;
}

interface ItemTooltipProps {
  itemId: string;
  count?: number;
  x: number;
  y: number;
  recipeMeta?: TooltipRecipeMeta;
}

const ERA_ROMAN: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
};

export const ItemTooltip: React.FC<ItemTooltipProps> = ({
  itemId,
  count,
  x,
  y,
  recipeMeta,
}) => {
  if (!itemId) return null;
  const info = getItemCatalogInfo(itemId);
  const tier = getItemTierStyle(itemId);

  const tooltipWidth = 264;
  const tooltipApproxHeight = recipeMeta ? 225 : 165;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  let left = x + 16;
  if (left + tooltipWidth > vw - 10) {
    left = Math.max(8, x - tooltipWidth - 14);
  }
  let top = y + 14;
  if (top + tooltipApproxHeight > vh - 10) {
    top = Math.max(8, y - tooltipApproxHeight - 10);
  }

  return (
    <div
      data-testid="mc-item-tooltip"
      className="pointer-events-none fixed z-[60] w-[264px] border-2 border-[#4d3b66] bg-[#140e1c]/96 p-2.5 text-[#f4ecff] shadow-[0_12px_30px_rgba(0,0,0,0.88),inset_0_0_0_1px_rgba(143,106,196,0.35)]"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      {/* Header: Icon + Name + Count + Category/Era */}
      <div className="flex items-start gap-2 border-b border-[#3a2c4f] pb-1.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#3c2d52] bg-[#1d1528]">
          <ItemIcon itemId={itemId} size={24} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-extrabold text-[#fff4d4]">
              {info.name}
            </span>
            {typeof count === 'number' && count > 1 && (
              <span className="shrink-0 font-mono text-[10px] font-bold text-[#ffd166] tabular-nums">
                ×{count}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
            <span className="text-[#b8a5d6]">{info.category}</span>
            <span className="text-[#695587]">·</span>
            <span className="text-[#ffd98a]">Era {ERA_ROMAN[info.era] ?? 'I'}</span>
            {tier && (
              <>
                <span className="text-[#695587]">·</span>
                <span style={{ color: tier.corner }}>{tier.label}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="mt-1.5 text-[10.5px] leading-snug text-[#ded3ee]">{info.desc}</p>

      {/* Stats chips */}
      {info.stats.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {info.stats.map((st) => (
            <span
              key={st}
              className="border border-[#5a4678] bg-[#241a33] px-1.5 py-0.5 text-[9.5px] font-bold text-[#aef092]"
            >
              {st}
            </span>
          ))}
        </div>
      )}

      {/* Recipe Cost Breakdown when hovering a recipe in the Recipe Book */}
      {recipeMeta && (
        <div className="mt-1.5 border-t border-[#322545] pt-1.5 text-[10px]">
          <div className="flex items-center justify-between gap-1 font-bold text-[#e6d7ff]">
            <span>Ingredientes:</span>
            {recipeMeta.requiresApothecary && !recipeMeta.hasApothecary ? (
              <span className="text-[#ff9b85]">Requiere Botica</span>
            ) : recipeMeta.requiresBench && !recipeMeta.hasBench ? (
              <span className="text-[#ffd166]">Requiere Mesa 3×3</span>
            ) : (
              <span className="text-[#9cf26d]">
                {Object.entries(recipeMeta.cost).every(
                  ([id, need]) => (recipeMeta.inventory[id] ?? 0) >= need
                )
                  ? '✓ Listo para crear'
                  : 'Faltan materiales'}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {Object.entries(recipeMeta.cost).map(([ingId, need]) => {
              const have = recipeMeta.inventory[ingId] ?? 0;
              const ok = have >= need;
              const ingName = getItemDef(ingId)?.name ?? ingId;
              return (
                <span
                  key={ingId}
                  className={`inline-flex items-center gap-1 border px-1 py-0.5 text-[9.5px] font-bold tabular-nums ${
                    ok
                      ? 'border-[#486e3b] bg-[#1b2917] text-[#b4f299]'
                      : 'border-[#7d3b32] bg-[#2b1715] text-[#ffb5a6]'
                  }`}
                >
                  <ItemIcon itemId={ingId} size={12} />
                  <span>{ingName}</span>
                  <span>
                    {have}/{need}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Purpose */}
      <div className="mt-1.5 text-[10px] leading-snug text-[#c8badf]">
        <span className="font-bold text-[#ffd67d]">Propósito: </span>
        {info.purpose}
      </div>

      {/* Hand Usage */}
      <div className="mt-1 text-[10px] leading-snug text-[#a9e4ff]">
        <span className="font-bold text-[#7ad8ff]">En mano: </span>
        {info.handAction}
      </div>

      {/* Dynamic recipes that consume this item */}
      {!recipeMeta && info.usedIn.length > 0 && (
        <div className="mt-1.5 border-t border-[#322545] pt-1 text-[9.5px] leading-snug text-[#b5a7cc]">
          <span className="font-bold text-[#d5c6eb]">Sirve para crear: </span>
          {info.usedIn.slice(0, 4).join(', ')}
          {info.usedIn.length > 4 ? ` (+${info.usedIn.length - 4})` : ''}
        </div>
      )}
    </div>
  );
};
