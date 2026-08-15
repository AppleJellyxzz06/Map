"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.segmentRoute = segmentRoute;
exports.findShortestPath = findShortestPath;
exports.getBuildingName = getBuildingName;
exports.getFloorName = getFloorName;
exports.getFloorLevel = getFloorLevel;
function normalizeOptions(options = {}) {
    var _a, _b, _c, _d, _e, _f;
    return {
        allowStairs: (_b = (_a = options.allowStairs) !== null && _a !== void 0 ? _a : options.allow_stairs) !== null && _b !== void 0 ? _b : true,
        allowElevator: (_d = (_c = options.allowElevator) !== null && _c !== void 0 ? _c : options.allow_elevator) !== null && _d !== void 0 ? _d : true,
        allowOutside: (_f = (_e = options.allowOutside) !== null && _e !== void 0 ? _e : options.allow_outside) !== null && _f !== void 0 ? _f : true,
    };
}
function getBuildingId(node) {
    var _a;
    return (_a = node.building_id) !== null && _a !== void 0 ? _a : "";
}
function getFloorId(node) {
    var _a;
    return (_a = node.floor_id) !== null && _a !== void 0 ? _a : "";
}
function getFloorName(data, floorId) {
    var _a, _b;
    const floor = data.floors.find((item) => item.floor_id === floorId || item.id === floorId);
    return (_b = (_a = floor === null || floor === void 0 ? void 0 : floor.name) !== null && _a !== void 0 ? _a : floor === null || floor === void 0 ? void 0 : floor.id) !== null && _b !== void 0 ? _b : floorId;
}
function getFloorLevel(data, floorId) {
    var _a, _b;
    const floor = data.floors.find((item) => item.floor_id === floorId || item.id === floorId);
    if (typeof (floor === null || floor === void 0 ? void 0 : floor.level) === "number")
        return floor.level;
    if (typeof (floor === null || floor === void 0 ? void 0 : floor.name) === "string") {
        const match = Number.parseInt((_b = (_a = floor.name.match(/\d+/)) === null || _a === void 0 ? void 0 : _a[0]) !== null && _b !== void 0 ? _b : "", 10);
        if (!Number.isNaN(match))
            return match;
    }
    return floorId;
}
function getBuildingName(data, buildingId) {
    var _a, _b;
    const building = data.buildings.find((item) => { var _a; return ((_a = item.building_id) !== null && _a !== void 0 ? _a : item.id) === buildingId; });
    return (_b = (_a = building === null || building === void 0 ? void 0 : building.building_name) !== null && _a !== void 0 ? _a : building === null || building === void 0 ? void 0 : building.name) !== null && _b !== void 0 ? _b : buildingId;
}
function getTransitionPenalty(from, to, edge) {
    var _a, _b;
    let penalty = (_b = (_a = edge.cost) === null || _a === void 0 ? void 0 : _a.penalty) !== null && _b !== void 0 ? _b : 0;
    if (from.floor_id !== to.floor_id) {
        if (edge.type === "elevator")
            penalty += 35;
        else if (edge.type === "stairs")
            penalty += 45;
        else if (edge.type === "skywalk")
            penalty += 15;
        else
            penalty += 25;
    }
    if (from.building_id !== to.building_id) {
        if (edge.type === "skywalk")
            penalty += 80;
        else if (edge.type === "outside")
            penalty += 90;
        else if (edge.type === "walk")
            penalty += 100;
        else
            penalty += 75;
    }
    return penalty;
}
function heuristic(a, b) {
    if (a.position.x_m === null || a.position.y_m === null || b.position.x_m === null || b.position.y_m === null) {
        let extra = 0;
        if (a.building_id !== b.building_id)
            extra += 100;
        if (a.floor_id !== b.floor_id)
            extra += 35;
        return extra;
    }
    let extra = 0;
    if (a.building_id !== b.building_id)
        extra += 100;
    if (a.floor_id !== b.floor_id)
        extra += 35;
    return Math.hypot(a.position.x_m - b.position.x_m, a.position.y_m - b.position.y_m) + extra;
}
function buildEdgeCost(from, to, edge) {
    var _a;
    const baseDistance = edge.distance_m || ((_a = edge.cost) === null || _a === void 0 ? void 0 : _a.distance) || 0;
    return baseDistance + getTransitionPenalty(from, to, edge);
}
function segmentRoute(data, route) {
    const nodeMap = new Map(data.nodes.map((node) => [node.id, node]));
    const resolvedRoute = typeof route[0] === "string"
        ? route.map((id) => nodeMap.get(id)).filter((node) => Boolean(node))
        : route;
    const segments = [];
    let currentGroup = [];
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
        if (!fromNode || !toNode)
            continue;
        if (getBuildingId(fromNode) !== getBuildingId(toNode)) {
            const targetBuilding = getBuildingName(data, getBuildingId(toNode));
            current.transitionInstruction = {
                type: "change_building",
                text: `เดินผ่านสะพานเชื่อมไปยังตึก ${targetBuilding}`,
                targetBuildingId: getBuildingId(toNode),
                targetFloorId: getFloorId(toNode),
            };
            continue;
        }
        const targetFloor = getFloorLevel(data, getFloorId(toNode));
        const direction = fromNode.type === "stairs" || toNode.type === "stairs" ? "ใช้บันได" : "ใช้ลิฟต์";
        current.transitionInstruction = {
            type: "change_floor",
            text: `${direction}ไปยังชั้น ${targetFloor} ตึก ${getBuildingName(data, getBuildingId(toNode))}`,
            targetBuildingId: getBuildingId(toNode),
            targetFloorId: getFloorId(toNode),
        };
    }
    return segments;
}
function findShortestPath(data, startId, goalId, options = {}) {
    var _a, _b, _c, _d, _e, _f, _g;
    const nodes = new Map(data.nodes.map((node) => [node.id, node]));
    if (!nodes.has(startId) || !nodes.has(goalId))
        return null;
    const resolvedOptions = normalizeOptions(options);
    const adjacency = new Map();
    for (const edge of data.edges) {
        if (!edge.walkable || edge.status !== "active")
            continue;
        const fromNode = nodes.get(edge.from);
        const toNode = nodes.get(edge.to);
        if (!fromNode || !toNode)
            continue;
        if (edge.type === "outside" && resolvedOptions.allowOutside === false)
            continue;
        if ((toNode.type === "stairs" || edge.type === "stairs") && resolvedOptions.allowStairs === false)
            continue;
        if ((toNode.type === "elevator" || edge.type === "elevator") && resolvedOptions.allowElevator === false)
            continue;
        const enhancedEdge = Object.assign(Object.assign({}, edge), { distance_m: edge.distance_m || ((_a = edge.cost) === null || _a === void 0 ? void 0 : _a.distance) || 0, cost: Object.assign(Object.assign({}, edge.cost), { penalty: getTransitionPenalty(fromNode, toNode, edge) }) });
        adjacency.set(edge.from, [...((_b = adjacency.get(edge.from)) !== null && _b !== void 0 ? _b : []), enhancedEdge]);
        if (edge.from !== edge.to) {
            adjacency.set(edge.to, [...((_c = adjacency.get(edge.to)) !== null && _c !== void 0 ? _c : []), Object.assign(Object.assign({}, enhancedEdge), { from: edge.to, to: edge.from })]);
        }
    }
    for (const connector of data.connectors) {
        if (!connector.enabled || connector.status !== "active")
            continue;
        const chain = connector.nodes.filter(Boolean);
        if (chain.length < 2)
            continue;
        const addConnection = (from, to) => {
            var _a;
            const connection = {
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
            adjacency.set(from, [...((_a = adjacency.get(from)) !== null && _a !== void 0 ? _a : []), connection]);
        };
        for (let index = 0; index < chain.length; index += 1) {
            for (let peer = index + 1; peer < chain.length; peer += 1) {
                addConnection(chain[index], chain[peer]);
                addConnection(chain[peer], chain[index]);
            }
        }
    }
    const open = new Set([startId]);
    const g = new Map([[startId, 0]]);
    const f = new Map([[startId, heuristic(nodes.get(startId), nodes.get(goalId))]]);
    const previous = new Map();
    while (open.size) {
        const current = [...open].sort((a, b) => { var _a, _b; return ((_a = f.get(a)) !== null && _a !== void 0 ? _a : Infinity) - ((_b = f.get(b)) !== null && _b !== void 0 ? _b : Infinity); })[0];
        if (!current)
            break;
        if (current === goalId) {
            const nodeIds = [current];
            let cursor = current;
            while (previous.has(cursor)) {
                cursor = previous.get(cursor);
                nodeIds.unshift(cursor);
            }
            return { nodeIds, distanceM: (_d = g.get(current)) !== null && _d !== void 0 ? _d : 0, segments: segmentRoute(data, nodeIds) };
        }
        open.delete(current);
        for (const edge of (_e = adjacency.get(current)) !== null && _e !== void 0 ? _e : []) {
            const nextNode = nodes.get(edge.to);
            if (!nextNode)
                continue;
            if (nextNode.type === "stairs" && resolvedOptions.allowStairs === false)
                continue;
            if (nextNode.type === "elevator" && resolvedOptions.allowElevator === false)
                continue;
            if (edge.type === "outside" && resolvedOptions.allowOutside === false)
                continue;
            const updatedCost = buildEdgeCost(nodes.get(current), nextNode, edge);
            const tentative = ((_f = g.get(current)) !== null && _f !== void 0 ? _f : Infinity) + updatedCost;
            if (tentative < ((_g = g.get(edge.to)) !== null && _g !== void 0 ? _g : Infinity)) {
                previous.set(edge.to, current);
                g.set(edge.to, tentative);
                f.set(edge.to, tentative + heuristic(nextNode, nodes.get(goalId)));
                open.add(edge.to);
            }
        }
    }
    return null;
}
