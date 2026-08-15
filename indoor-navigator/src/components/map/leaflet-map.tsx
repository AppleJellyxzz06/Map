"use client";
import { ImageOverlay, MapContainer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import type { NavigationNode } from "@/types/navigation";
import "leaflet/dist/leaflet.css";

function FitBounds({ nodes }: { nodes: NavigationNode[] }) { const map = useMap(); const points = nodes.filter((n) => n.position.x_m != null && n.position.y_m != null).map((n) => [n.position.y_m!, n.position.x_m!] as [number, number]); if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [24, 24] }); return null; }
export function LeafletMap({ nodes, routeIds, width, height, mapAsset }: { nodes: NavigationNode[]; routeIds: string[]; width: number; height: number; mapAsset: string | null }) {
  const visible = nodes.filter((n) => n.position.x_m != null && n.position.y_m != null);
  const route = routeIds.map((id) => nodes.find((n) => n.id === id)).filter((n): n is NavigationNode => Boolean(n && n.position.x_m != null && n.position.y_m != null)).map((n) => [n.position.y_m!, n.position.x_m!] as [number, number]);
  return <MapContainer crs={L.CRS.Simple} center={[height / 2, width / 2]} zoom={3} minZoom={1} className="h-full min-h-[420px] w-full rounded-2xl"><FitBounds nodes={visible}/>{mapAsset && <ImageOverlay url={mapAsset} bounds={[[0, 0], [height, width]]}/>} {visible.map((node) => <Marker key={node.id} position={[node.position.y_m!, node.position.x_m!]} title={`${node.name} (${node.type})`} icon={L.divIcon({ className: "node-marker", html: `<span>${node.name}</span>` })}/>) }{route.length > 1 && <Polyline positions={route} pathOptions={{ color: "#0f766e", weight: 5 }} />}</MapContainer>;
}
