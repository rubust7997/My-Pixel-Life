import { splitCurrency } from '../engine/currency';

interface CoinAmountProps {
  copper: number;
  className?: string;
}

export function CoinAmount({ copper, className = '' }: CoinAmountProps) {
  const { daggers, gold, silver, copper: cp } = splitCurrency(copper);
  const showCopper = cp > 0 || (daggers === 0 && gold === 0 && silver === 0);

  return (
    <span className={`inline-flex items-center gap-1 font-mono-tabular ${className}`}>
      {daggers > 0 && (
        <span
          title="Imperial Dagger (100 Gold)"
          className="inline-flex items-center gap-0.5 text-cyan-300 font-semibold"
        >
          <span>{daggers}</span>
          <span className="text-[10px] tracking-tight">ID</span>
        </span>
      )}
      {gold > 0 && (
        <span title="Gold (100 Silver)" className="text-[#f7d66d] font-semibold">
          {gold}g
        </span>
      )}
      {silver > 0 && (
        <span title="Silver (100 Copper)" className="text-slate-200 font-semibold">
          {silver}s
        </span>
      )}
      {showCopper && (
        <span title="Copper" className="text-[#e08b58] font-semibold">
          {cp}c
        </span>
      )}
    </span>
  );
}
