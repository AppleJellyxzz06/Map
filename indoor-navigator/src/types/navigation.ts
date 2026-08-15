export type NodeType =
  | "intersection"
  | "elevator"
  | "stairs"
  | "outside"
  | "building_bridge"
  | "building_entrance"
  | "room"
  | string;

export type EdgeType = "walk" | "elevator" | "stairs" | "skywalk" | "outside" | "connector" | string;

export interface Position { x_m: number | null; y_m: number | null; }
export interface NavigationFlags { walkable: boolean; accessible: boolean | null; }
export interface NavigationNode {
  id: string;
  building_id: string;
  floor_id: string;
  type: NodeType;
  name: string;
  position: Position;
  qr_id: string | null;
  navigation: NavigationFlags;
  status: "active" | "unverified" | string;
  metadata: Record<string, unknown>;
}

export interface EdgeCost { distance: number; time_seconds: number | null; penalty: number; }
export interface NavigationEdge {
  id: string;
  from: string;
  to: string;
  type: EdgeType;
  distance_m: number;
  direction: string;
  walkable: boolean;
  accessible: boolean | null;
  status: string;
  cost: EdgeCost;
}

export interface Floor {
  id: string;
  floor_id: string;
  building_id: string;
  level: number;
  map_svg_url: string;
  name?: string;
  width_m?: number | null;
  height_m?: number | null;
  map_asset?: string | null;
  status?: string;
}

export interface Building {
  id: string;
  building_id: string;
  building_name: string;
  floors: Floor[];
  name?: string;
  status?: string;
}

export interface Connector {
  id: string; type: "elevator" | "stairs" | string; name: string;
  nodes: string[]; status: string; enabled: boolean; metadata: Record<string, unknown>;
}
export interface Destination { id: string; name: string; node_id: string; [key: string]: unknown; }
export interface QRAnchor { id: string; node_id: string; [key: string]: unknown; }
export interface MapConfig {
  schema_version: string;
  map: { id: string; name: string; unit: string };
  routing: {
    algorithm: string;
    default_cost: string;
    allow_stairs?: boolean;
    allow_elevator?: boolean;
    allow_outside?: boolean;
    allowStairs?: boolean;
    allowElevator?: boolean;
    allowOutside?: boolean;
    avoid_inaccessible: boolean;
  };
}
export interface NavigationData {
  buildings: Building[]; floors: Floor[]; nodes: NavigationNode[]; edges: NavigationEdge[];
  connectors: Connector[]; destinations: Destination[]; qr_checkpoints: QRAnchor[]; map: MapConfig;
}

export interface TransitionInstruction {
  type: "change_floor" | "change_building";
  text: string;
  targetBuildingId: string;
  targetFloorId: string;
}

export interface RouteSegment {
  buildingId: string;
  floorId: string;
  nodes: NavigationNode[];
  transitionInstruction?: TransitionInstruction;
}

export interface RouteResult { nodeIds: string[]; distanceM: number; segments?: RouteSegment[]; }
