"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo } from "react";
import { useNavigatorStore } from "@/lib/store";
import { findShortestPath } from "@/lib/pathfinder";
import type { NavigationData } from "@/types/navigation";
const LeafletMap = dynamic(() => import("./leaflet-map").then((m) => m.LeafletMap), { ssr: false, loading: () => <div className="h-[420px] animate-pulse rounded-2xl bg-slate-200"/> });
export function MapShell({ data }: { data: NavigationData }) {
  const floorId = useNavigatorStore((s) => s.floorId) ?? data.floors[0]?.id;
  const start = useNavigatorStore((s) => s.startNodeId);
  const goal = useNavigatorStore((s) => s.goalNodeId);
  const setFloor = useNavigatorStore((s) => s.setFloor);
  const floor = data.floors.find((f) => f.id === floorId);
  const nodes = data.nodes.filter((n) => n.floor_id === floorId);
  const route = useMemo(() => start && goal ? findShortestPath(data, start, goal, data.map.routing) : null, [data, start, goal]);
  const activeRouteIds = useMemo(() => {
    if (!route) return [];
    const visibleIds = new Set(nodes.map((node) => node.id));
    return route.nodeIds.filter((id) => visibleIds.has(id));
  }, [route, nodes]);

  useEffect(() => {
    if (!route?.segments?.length) return;
    if (!floorId) {
      setFloor(route.segments[0].floorId);
      return;
    }

    const segmentFloors = new Set(route.segments.map((segment) => segment.floorId));
    if (!segmentFloors.has(floorId)) {
      setFloor(route.segments[0].floorId);
      return;
    }

    const currentSegmentIndex = route.segments.findIndex((segment) => segment.floorId === floorId);
    if (currentSegmentIndex === -1) return;
    if (activeRouteIds.length === 0 && currentSegmentIndex < route.segments.length - 1) {
      setFloor(route.segments[currentSegmentIndex + 1].floorId);
    }
  }, [route, floorId, activeRouteIds, setFloor]);

  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div><p className="text-sm font-semibold text-ink">{floor?.name ?? "No floor selected"}</p><p className="text-xs text-slate-500">{nodes.length} mapped nodes · {floor?.width_m}m × {floor?.height_m}m</p></div>{route && <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">{route.distanceM}m route</span>}</div><div className="h-[420px] p-2"><LeafletMap nodes={nodes} routeIds={activeRouteIds} width={floor?.width_m ?? 30} height={floor?.height_m ?? 25} mapAsset={floor?.map_asset ?? null}/></div></section>;
}
