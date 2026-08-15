import type {
  NavigationData,
  NavigationEdge,
  NavigationNode,
  RouteResult,
  RouteSegment,
  TransitionInstruction,
} from "@/types/navigation";

export interface PathOptions {
  allowStairs?: boolean;
  allowElevator?: boolean;
  allowOutside?: boolean;
  allow_stairs?: boolean;
  allow_elevator?: boolean;
  allow_outside?: boolean;
}

function normalizeOptions(options: PathOptions = {}): Required<Pick<PathOptions, "allowStairs" | "allowElevator" | "allowOutside">> {
  return {
    allowStairs: options.allowStairs ?? options.allow_stairs ?? true,
    allowElevator: options.allowElevator ?? options.allow_elevator ?? true,
    allowOutside: options.allowOutside ?? options.allow_outside ?? true,
  };
}

function getBuildingId(node: Pick<NavigationNode, "building_id">): string {
  return node.building_id ?? "";
}

function getFloorId(node: Pick<NavigationNode, "floor_id">): string {
  return node.floor_id ?? "";
}

function getFloorName(data: NavigationData, floorId: string): string {
  const floor = data.floors.find((item) => item.floor_id === floorId || item.id === floorId);
  return floor?.name ?? floor?.id ?? floorId;
}

function getFloorLevel(data: NavigationData, floorId: string): number | string {
  const floor = data.floors.find((item) => item.floor_id === floorId || item.id === floorId);
  if (typeof floor?.level === "number") return floor.level;
  if (typeof floor?.name === "string") {
    const match = Number.parseInt(floor.name.match(/\d+/)?.[0] ?? "", 10);
    if (!Number.isNaN(match)) return match;
  }
  return floorId;
}

function getBuildingName(data: NavigationData, buildingId: string): string {
  const building = data.buildings.find((item) => (item.building_id ?? item.id) === buildingId);
  return building?.building_name ?? building?.name ?? buildingId;
}

function getTransitionPenalty(from: NavigationNode, to: NavigationNode, edge: NavigationEdge): number {
  let penalty = edge.cost?.penalty ?? 0;

  if (from.floor_id !== to.floor_id) {
    if (edge.type === "elevator") penalty += 35;
    else if (edge.type === "stairs") penalty += 45;
    else if (edge.type === "skywalk") penalty += 15;
    else penalty += 25;
  }

  if (from.building_id !== to.building_id) {
    if (edge.type === "skywalk") penalty += 80;
    else if (edge.type === "outside") penalty += 90;
    else if (edge.type === "walk") penalty += 100;
    else penalty += 75;
  }

  return penalty;
}

function heuristic(a: NavigationNode, b: NavigationNode): number {
  if (a.position.x_m === null || a.position.y_m === null || b.position.x_m === null || b.position.y_m === null) {
    let extra = 0;
    if (a.building_id !== b.building_id) extra += 100;
    if (a.floor_id !== b.floor_id) extra += 35;
    return extra;
  }

  let extra = 0;
  if (a.building_id !== b.building_id) extra += 100;
  if (a.floor_id !== b.floor_id) extra += 35;
  return Math.hypot(a.position.x_m - b.position.x_m, a.position.y_m - b.position.y_m) + extra;
}

function buildEdgeCost(from: NavigationNode, to: NavigationNode, edge: NavigationEdge): number {
  const baseDistance = edge.distance_m || edge.cost?.distance || 0;
  return baseDistance + getTransitionPenalty(from, to, edge);
}

export function segmentRoute(data: NavigationData, route: NavigationNode[] | string[]): RouteSegment[] {
  const nodeMap = new Map(data.nodes.map((node) => [node.id, node]));
  const resolvedRoute = typeof route[0] === "string"
    ? (route as string[]).map((id) => nodeMap.get(id)).filter((node): node is NavigationNode => Boolean(node))
    : (route as NavigationNode[]);

  const segments: RouteSegment[] = [];
  let currentGroup: NavigationNode[] = [];

  for (const node of resolvedRoute) {
    const lastNode = currentGroup[currentGroup.length - 1];
    if (!lastNode) {
      currentGroup = [node];
      continue;
    }

    if (getBuildingId(lastNode) === getBuildingId(node) && getFloorId(lastNode) === getFloorId(node)) {
      currentGroup.push(node);
      continue;
    }

    segments.push({ buildingId: getBuildingId(lastNode), floorId: getFloorId(lastNode), nodes: [...currentGroup] });
    currentGroup = [node];
  }

  if (currentGroup.length) {
    segments.push({ buildingId: getBuildingId(currentGroup[0]), floorId: getFloorId(currentGroup[0]), nodes: [...currentGroup] });
  }

  for (let index = 0; index < segments.length - 1; index += 1) {
    const current = segments[index];
    const next = segments[index + 1];
    const fromNode = current.nodes[current.nodes.length - 1];
    const toNode = next.nodes[0];

    if (!fromNode || !toNode) continue;

    if (getBuildingId(fromNode) !== getBuildingId(toNode)) {
      const targetBuilding = getBuildingName(data, getBuildingId(toNode));
      current.transitionInstruction = {
        type: "change_building",
        text: `เดินผ่านสะพานเชื่อมไปยังตึก ${targetBuilding}`,
        targetBuildingId: getBuildingId(toNode),
        targetFloorId: getFloorId(toNode),
      } as TransitionInstruction;
      continue;
    }

    const targetFloor = getFloorLevel(data, getFloorId(toNode));
    const direction = fromNode.type === "stairs" || toNode.type === "stairs" ? "ใช้บันได" : "ใช้ลิฟต์";
    current.transitionInstruction = {
      type: "change_floor",
      text: `${direction}ไปยังชั้น ${targetFloor} ตึก ${getBuildingName(data, getBuildingId(toNode))}`,
      targetBuildingId: getBuildingId(toNode),
      targetFloorId: getFloorId(toNode),
    } as TransitionInstruction;
  }

  return segments;
}

export function findShortestPath(data: NavigationData, startId: string, goalId: string, options: PathOptions = {}): RouteResult | null {
  const nodes = new Map(data.nodes.map((node) => [node.id, node]));
  if (!nodes.has(startId) || !nodes.has(goalId)) return null;

  const resolvedOptions = normalizeOptions(options);
  const adjacency = new Map<string, NavigationEdge[]>();

  for (const edge of data.edges) {
    if (!edge.walkable || edge.status !== "active") continue;

    const fromNode = nodes.get(edge.from);
    const toNode = nodes.get(edge.to);
    if (!fromNode || !toNode) continue;

    if (edge.type === "outside" && resolvedOptions.allowOutside === false) continue;
    if ((toNode.type === "stairs" || edge.type === "stairs") && resolvedOptions.allowStairs === false) continue;
    if ((toNode.type === "elevator" || edge.type === "elevator") && resolvedOptions.allowElevator === false) continue;

    const enhancedEdge: NavigationEdge = {
      ...edge,
      distance_m: edge.distance_m || edge.cost?.distance || 0,
      cost: {
        ...edge.cost,
        penalty: getTransitionPenalty(fromNode, toNode, edge),
      },
    };

    adjacency.set(edge.from, [...(adjacency.get(edge.from) ?? []), enhancedEdge]);
    if (edge.from !== edge.to) {
      adjacency.set(edge.to, [...(adjacency.get(edge.to) ?? []), { ...enhancedEdge, from: edge.to, to: edge.from }]);
    }
  }

  for (const connector of data.connectors) {
    if (!connector.enabled || connector.status !== "active") continue;
    const chain = connector.nodes.filter(Boolean);
    if (chain.length < 2) continue;

    const addConnection = (from: string, to: string) => {
      const connection: NavigationEdge = {
        id: `${connector.id}-${from}-${to}`,
        from,
        to,
        type: connector.type === "elevator" ? "elevator" : connector.type === "stairs" ? "stairs" : "walk",
        distance_m: 0,
        direction: "vertical",
        walkable: true,
        accessible: connector.type === "elevator",
        status: "active",
        cost: { distance: 0, time_seconds: null, penalty: connector.type === "elevator" ? 35 : 45 },
      };
      adjacency.set(from, [...(adjacency.get(from) ?? []), connection]);
    };

    for (let index = 0; index < chain.length; index += 1) {
      for (let peer = index + 1; peer < chain.length; peer += 1) {
        addConnection(chain[index], chain[peer]);
        addConnection(chain[peer], chain[index]);
      }
    }
  }

  const open = new Set([startId]);
  const g = new Map<string, number>([[startId, 0]]);
  const f = new Map<string, number>([[startId, heuristic(nodes.get(startId)!, nodes.get(goalId)!)] ]);
  const previous = new Map<string, string>();

  while (open.size) {
    const current = [...open].sort((a, b) => (f.get(a) ?? Infinity) - (f.get(b) ?? Infinity))[0];
    if (!current) break;

    if (current === goalId) {
      const nodeIds = [current];
      let cursor = current;
      while (previous.has(cursor)) {
        cursor = previous.get(cursor)!;
        nodeIds.unshift(cursor);
      }

      return { nodeIds, distanceM: g.get(current) ?? 0, segments: segmentRoute(data, nodeIds) };
    }

    open.delete(current);

    for (const edge of adjacency.get(current) ?? []) {
      const nextNode = nodes.get(edge.to);
      if (!nextNode) continue;

      if (nextNode.type === "stairs" && resolvedOptions.allowStairs === false) continue;
      if (nextNode.type === "elevator" && resolvedOptions.allowElevator === false) continue;
      if (edge.type === "outside" && resolvedOptions.allowOutside === false) continue;

      const updatedCost = buildEdgeCost(nodes.get(current)!, nextNode, edge);
      const tentative = (g.get(current) ?? Infinity) + updatedCost;

      if (tentative < (g.get(edge.to) ?? Infinity)) {
        previous.set(edge.to, current);
        g.set(edge.to, tentative);
        f.set(edge.to, tentative + heuristic(nextNode, nodes.get(goalId)!));
        open.add(edge.to);
      }
    }
  }

  return null;
}

export { getBuildingName, getFloorName, getFloorLevel };
