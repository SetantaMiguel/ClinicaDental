import { TrendingDown, TrendingUp } from "lucide-react";

interface ValidaProps {
    value: number;
    compact?: boolean;
}

export default function ValidaMesAnterior({ value, compact = false }: ValidaProps) {
    if (!value || value === 0) return null;

    const isPositive = value > 0;
    const formattedValue = `${isPositive ? "+" : ""}${value}%`;

    return (
        <span
            className={`inline-flex items-center rounded-full font-semibold ${
                compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
            } ${
                isPositive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
            }`}
            title={`${formattedValue} vs. mes anterior`}
        >
            {isPositive ? (
                <TrendingUp className={`${compact ? "mr-1 h-3 w-3" : "mr-1 h-3.5 w-3.5"}`} />
            ) : (
                <TrendingDown className={`${compact ? "mr-1 h-3 w-3" : "mr-1 h-3.5 w-3.5"}`} />
            )}
            <span className="tabular-nums">{formattedValue}</span>
            {!compact && (
                <span className="ml-1.5 font-normal text-slate-500">vs. mes anterior</span>
            )}
        </span>
    );
}
