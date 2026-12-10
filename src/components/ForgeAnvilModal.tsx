import React, { useMemo, useState } from 'react';
import { Flame, Hammer, Shield, Swords, Wrench, X } from 'lucide-react';
import { getItemDef, RECIPES, RecipeDef } from '../game/gameData';
import { hasItems } from '../game/gameRules';
import { getTemperUpgradeSpec, MAX_FORGE_TEMPER_LEVEL } from '../game/minecraftProgression';
import { ItemIcon, StructureIcon } from './GameArtIcons';
import { ItemTooltip } from './ItemTooltip';

interface ForgeAnvilModalProps {
  inventory: Record<string, number>;
  forgeTemperLevel: number;
  onClose: () => void;
  onCraft: (recipeId: string) => void;
  onTemper: () => void;
}

type ForgeFilter = 'todo' | 'armas' | 'herramientas' | 'armaduras';

const MC_PANEL =
  'border-2 border-[#6e665b] bg-[#26221e] shadow-[0_24px_65px_rgba(0,0,0,0.85),inset_2px_2px_0_rgba(255,248,232,0.12),inset_-2px_-2px_0_rgba(10,8,6,0.75)]';

export const ForgeAnvilModal: React.FC<ForgeAnvilModalProps> = ({
  inventory,
  forgeTemperLevel,
  onClose,
  onCraft,
  onTemper,
}) => {
  const [filter, setFilter] = useState<ForgeFilter>('todo');
  const [hovered, setHovered] = useState<{ itemId: string; x: number; y: number } | null>(null);

  const temperSpec = getTemperUpgradeSpec(forgeTemperLevel);
  const canTemper = temperSpec ? hasItems(inventory, temperSpec.cost) : false;

  const forgeRecipes = useMemo(() => {
    return RECIPES.filter((r) => {
      if (r.group !== 'herramientas' && r.group !== 'armaduras') return false;
      const def = getItemDef(r.out);
      if (filter === 'armas') return def?.type === 'weapon';
      if (filter === 'herramientas') return def?.type === 'tool';
      if (filter === 'armaduras') return r.group === 'armaduras' || def?.type === 'armor';
      return true;
    });
  }, [filter]);

  const atkPct = forgeTemperLevel * 15;
  const defBonus = forgeTemperLevel * 2;

  const handleHover = (e: React.MouseEvent, itemId: string) => {
    setHovered({ itemId, x: e.clientX, y: e.clientY });
  };

  const renderRecipeCard = (r: RecipeDef) => {
    const def = getItemDef(r.out);
    const affordable = hasItems(inventory, r.cost);
    const owned = inventory[r.out] ?? 0;
    const statText = def?.power
      ? `${def.type === 'weapon' ? 'ATQ' : 'POD'} ${def.power}`
      : def?.defense
        ? `DEF +${def.defense}`
        : '';

    return (
      <div
        key={r.id}
        onMouseEnter={(e) => handleHover(e, r.out)}
        onMouseMove={(e) => handleHover(e, r.out)}
        onMouseLeave={() => setHovered(null)}
        className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 transition-colors ${
          affordable
            ? 'border-[#5a5042] bg-[#2e2923] hover:border-[#d4a459]'
            : 'border-[#38322b] bg-[#211e1a] opacity-85'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center border border-[#14110e] bg-[#1a1714]">
            <ItemIcon itemId={r.out} size={26} />
            {owned > 0 && (
              <span className="absolute right-0.5 bottom-0 font-mono text-[9px] font-bold text-[#ffd166] tabular-nums">
                {owned}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-bold text-[#f7ecd2]">
                {def?.name ?? r.out}
              </span>
              {statText && (
                <span className="shrink-0 font-mono text-[10px] font-bold text-[#aef092] tabular-nums">
                  {statText}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] tabular-nums">
              {Object.entries(r.cost).map(([ingId, qty]) => {
                const have = inventory[ingId] ?? 0;
                const ok = have >= qty;
                return (
                  <span
                    key={ingId}
                    className={`inline-flex items-center gap-0.5 font-semibold ${
                      ok ? 'text-[#c9d4ba]' : 'text-[#f08b7d]'
                    }`}
                  >
                    <ItemIcon itemId={ingId} size={13} />
                    <span>
                      {have}/{qty}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!affordable}
          onClick={() => onCraft(r.id)}
          className={`shrink-0 whitespace-nowrap border px-2.5 py-1 text-[11px] font-bold transition-colors ${
            affordable
              ? 'border-[#e6b763] bg-[#5a3f1c] text-[#fff3d1] hover:bg-[#704f23] cursor-pointer'
              : 'border-[#3c362e] bg-[#25211c] text-[#7a7165] cursor-not-allowed'
          }`}
        >
          Forjar
        </button>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Yunque de Forja"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-2.5 sm:p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`flex max-h-[92vh] w-full max-w-[660px] flex-col text-[#f3ead5] ${MC_PANEL}`}>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#463f37] bg-[#1e1b18] px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <StructureIcon kind="yunque" size={28} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-sm sm:text-base font-bold tracking-wide text-[#fbf1d6]">
                  Yunque de Forja
                </h2>
                <span className="text-[11px] font-semibold text-[#ffbe6b] tabular-nums">
                  Templado Nv.{forgeTemperLevel}/{MAX_FORGE_TEMPER_LEVEL}
                  {forgeTemperLevel > 0 ? ` · +${atkPct}% ATQ · +${defBonus} DEF` : ''}
                </span>
              </div>
              <p className="truncate text-[11px] text-[#b8aa90]">
                Forja armas, herramientas y armaduras, y templa permanentemente el arsenal del reino.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Yunque de Forja"
            className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#5c5449] bg-[#363029] text-[#efe4cb] hover:border-[#dfd3b8] hover:bg-[#433b32] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Royal Tempering Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#443b31] bg-[#2c241c] px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Flame className="h-4 w-4 shrink-0 text-[#ff9f43]" />
            {temperSpec ? (
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#ffe3a8]">{temperSpec.title}</div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] text-[#cbbca1]">
                  <span>{temperSpec.bonusLabel}</span>
                  <span className="text-[#6e604c]">·</span>
                  <span className="inline-flex items-center gap-2 tabular-nums">
                    {Object.entries(temperSpec.cost).map(([ingId, qty]) => {
                      const have = inventory[ingId] ?? 0;
                      return (
                        <span
                          key={ingId}
                          className={`inline-flex items-center gap-0.5 font-semibold ${
                            have >= qty ? 'text-[#b9eb9b]' : 'text-[#f29182]'
                          }`}
                        >
                          <ItemIcon itemId={ingId} size={13} />
                          {have}/{qty}
                        </span>
                      );
                    })}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs font-bold text-[#b9eb9b]">
                Arsenal Templado al Máximo (Nv. 3/3 · +45% Ataque · +6 Defensa a todo el reino)
              </div>
            )}
          </div>

          {temperSpec && (
            <button
              type="button"
              disabled={!canTemper}
              onClick={onTemper}
              data-testid="btn-temper-arsenal"
              className={`shrink-0 whitespace-nowrap border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                canTemper
                  ? 'border-[#ffd166] bg-[#9c5218] text-[#fff8e2] hover:bg-[#b5621e] cursor-pointer'
                  : 'border-[#4a3f34] bg-[#241e19] text-[#7c7061] cursor-not-allowed'
              }`}
            >
              Templar Arsenal (Nv.{temperSpec.nextLevel})
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 border-b border-[#3d362e] bg-[#201d19] px-3.5 py-1.5">
          {(
            [
              { id: 'todo', label: 'Todo', icon: Hammer },
              { id: 'armas', label: 'Armas', icon: Swords },
              { id: 'herramientas', label: 'Herramientas', icon: Wrench },
              { id: 'armaduras', label: 'Armaduras', icon: Shield },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border border-[#c79a52] bg-[#3d3121] text-[#fff1cc]'
                    : 'border border-transparent text-[#b8aa90] hover:bg-[#2b2620] hover:text-[#f3ead5]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Recipes Grid */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-y-auto p-3 sm:grid-cols-2">
          {forgeRecipes.map(renderRecipeCard)}
        </div>
      </div>

      {hovered && (
        <ItemTooltip
          itemId={hovered.itemId}
          count={inventory[hovered.itemId]}
          x={hovered.x}
          y={hovered.y}
        />
      )}
    </div>
  );
};
