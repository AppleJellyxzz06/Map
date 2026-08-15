import { MapShell } from "@/components/map/map-shell";
import { NavigationPanel } from "@/components/ui/navigation-panel";
import { loadNavigationData } from "@/lib/data-loader";
import { Compass } from "lucide-react";
export default async function HomePage() { const data = await loadNavigationData(); return <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8"><header className="mb-6"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Hardware-free web navigator</p><h1 className="mt-2 flex items-center gap-2 text-3xl font-bold text-ink md:text-4xl"><Compass className="h-8 w-8 text-teal-700"/>{data.map.map.name}</h1><p className="mt-2 max-w-2xl text-slate-600">Indoor map scaffold powered by source-confirmed floor, node and edge data.</p></header><div className="grid gap-5 lg:grid-cols-[320px_1fr]"><NavigationPanel data={data}/><MapShell data={data}/></div></main>; }
