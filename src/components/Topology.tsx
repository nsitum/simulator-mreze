import { useEffect, useMemo, useState } from 'react';
import { cidrToMaskInt, intToIp, ipToInt, validateIP } from '../utils/IpUtils';

const TOPOLOGY_STORAGE_KEY = 'mreze-simulator-topology';

type NodeType = 'pc' | 'router';

type Node = {
  id: number;
  type: NodeType;
  x: number;
  y: number;
  name: string;
  ip: string;
  mask: number;
};

type Edge = {
  from: number;
  to: number;
  color: string;
};

type SimulationResult = {
  status: 'idle' | 'success' | 'blocked';
  message: string;
  path: number[];
  blockedEdge?: [number, number];
};

type PacketAnimation = {
  visible: boolean;
  x: number;
  y: number;
  progress: number;
  fromName: string;
  toName: string;
  delivered: boolean;
};

type SubnetSummary = {
  key: string;
  cidr: number;
  networkAddress: string;
  members: string[];
};

const DEFAULT_PACKET_ANIMATION: PacketAnimation = {
  visible: false,
  x: 0,
  y: 0,
  progress: 0,
  fromName: '',
  toName: '',
  delivered: false,
};

const isNodeType = (value: unknown): value is NodeType =>
  value === 'pc' || value === 'router';

const isNode = (value: unknown): value is Node => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<Node>;

  return (
    typeof candidate.id === 'number' &&
    isNodeType(candidate.type) &&
    typeof candidate.x === 'number' &&
    typeof candidate.y === 'number' &&
    typeof candidate.name === 'string' &&
    typeof candidate.ip === 'string' &&
    typeof candidate.mask === 'number'
  );
};

const isEdge = (value: unknown): value is Edge => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<Edge>;

  return (
    typeof candidate.from === 'number' &&
    typeof candidate.to === 'number' &&
    typeof candidate.color === 'string'
  );
};

const loadStoredTopology = () => {
  if (typeof window === 'undefined') {
    return {
      nodes: [] as Node[],
      edges: [] as Edge[],
      storageMessage: '',
    };
  }

  const savedTopology = window.localStorage.getItem(TOPOLOGY_STORAGE_KEY);

  if (!savedTopology) {
    return {
      nodes: [] as Node[],
      edges: [] as Edge[],
      storageMessage: '',
    };
  }

  try {
    const parsed = JSON.parse(savedTopology) as {
      nodes?: unknown;
      edges?: unknown;
    };

    return {
      nodes:
        Array.isArray(parsed.nodes) && parsed.nodes.every(isNode)
          ? parsed.nodes
          : [],
      edges:
        Array.isArray(parsed.edges) && parsed.edges.every(isEdge)
          ? parsed.edges
          : [],
      storageMessage: 'Topologija je učitana iz lokalne pohrane.',
    };
  } catch {
    return {
      nodes: [] as Node[],
      edges: [] as Edge[],
      storageMessage: 'Spremljena topologija nije mogla biti učitana.',
    };
  }
};

function Topology() {
  const initialTopology = useMemo(() => loadStoredTopology(), []);

  const [nodes, setNodes] = useState<Node[]>(initialTopology.nodes);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [edges, setEdges] = useState<Edge[]>(initialTopology.edges);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const [editingNode, setEditingNode] = useState<Node | null>(null);
  const [tempIp, setTempIp] = useState('');
  const [tempMask, setTempMask] = useState('24');
  const [ipError, setIpError] = useState('');
  const [networkMessage, setNetworkMessage] = useState('');
  const [sourceNodeId, setSourceNodeId] = useState('');
  const [destinationNodeId, setDestinationNodeId] = useState('');
  const [simulationResult, setSimulationResult] = useState<SimulationResult>({
    status: 'idle',
    message: 'Odaberite izvor i odredište pa pokrenite simulaciju prijenosa.',
    path: [],
  });
  const [packetAnimation, setPacketAnimation] = useState<PacketAnimation>(
    DEFAULT_PACKET_ANIMATION,
  );
  const [storageMessage, setStorageMessage] = useState(
    initialTopology.storageMessage,
  );

  const nodeMap = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes],
  );

  const pathSegments = useMemo(() => {
    const segments = new Set<string>();

    for (let i = 0; i < simulationResult.path.length - 1; i += 1) {
      const from = simulationResult.path[i];
      const to = simulationResult.path[i + 1];
      segments.add([from, to].sort((a, b) => a - b).join('-'));
    }

    return segments;
  }, [simulationResult.path]);

  const blockedSegment = useMemo(() => {
    if (!simulationResult.blockedEdge) {
      return null;
    }

    return [...simulationResult.blockedEdge]
      .sort((a, b) => a - b)
      .join('-');
  }, [simulationResult.blockedEdge]);

  const subnetSummaries = useMemo<SubnetSummary[]>(() => {
    const grouped = new Map<string, SubnetSummary>();

    nodes.forEach((node) => {
      if (!node.ip) {
        return;
      }

      const networkInt = ipToInt(node.ip) & cidrToMaskInt(node.mask);
      const networkAddress = intToIp(networkInt);
      const key = `${networkAddress}/${node.mask}`;
      const existing = grouped.get(key);

      if (existing) {
        existing.members.push(node.name);
        return;
      }

      grouped.set(key, {
        key,
        cidr: node.mask,
        networkAddress,
        members: [node.name],
      });
    });

    return Array.from(grouped.values()).sort((a, b) =>
      a.networkAddress.localeCompare(b.networkAddress),
    );
  }, [nodes]);

  useEffect(() => {
    window.localStorage.setItem(
      TOPOLOGY_STORAGE_KEY,
      JSON.stringify({ nodes, edges }),
    );
  }, [edges, nodes]);

  useEffect(() => {
    if (simulationResult.status !== 'success' || simulationResult.path.length < 2) {
      return;
    }

    const routeNodes = simulationResult.path
      .map((nodeId) => nodeMap.get(nodeId))
      .filter((node): node is Node => Boolean(node));

    if (routeNodes.length < 2) {
      return;
    }

    const segmentDuration = 900;
    let animationFrameId = 0;
    let startTime: number | null = null;

    const animatePacket = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const totalSegments = routeNodes.length - 1;
      const totalDuration = totalSegments * segmentDuration;
      const boundedElapsed = Math.min(elapsed, totalDuration);
      const segmentIndex = Math.min(
        Math.floor(boundedElapsed / segmentDuration),
        totalSegments - 1,
      );
      const rawSegmentProgress =
        (boundedElapsed - segmentIndex * segmentDuration) / segmentDuration;
      const segmentProgress = Math.min(Math.max(rawSegmentProgress, 0), 1);
      const fromNode = routeNodes[segmentIndex];
      const toNode = routeNodes[segmentIndex + 1];
      const fromX = fromNode.x + 25;
      const fromY = fromNode.y + 25;
      const toX = toNode.x + 25;
      const toY = toNode.y + 25;
      const easedProgress = 0.5 - Math.cos(segmentProgress * Math.PI) / 2;

      setPacketAnimation({
        visible: true,
        x: fromX + (toX - fromX) * easedProgress,
        y: fromY + (toY - fromY) * easedProgress,
        progress: Math.round(
          ((segmentIndex + segmentProgress) / totalSegments) * 100,
        ),
        fromName: fromNode.name,
        toName: toNode.name,
        delivered: boundedElapsed >= totalDuration,
      });

      if (boundedElapsed < totalDuration) {
        animationFrameId = window.requestAnimationFrame(animatePacket);
      }
    };

    animationFrameId = window.requestAnimationFrame(animatePacket);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [nodeMap, simulationResult.path, simulationResult.status]);

  const getNextNodeNumber = (type: NodeType) => {
    const prefix = type === 'pc' ? 'PC' : 'Router';

    return nodes.reduce((highest, node) => {
      if (node.type !== type) {
        return highest;
      }

      const match = node.name.match(new RegExp(`^${prefix}\\s+(\\d+)$`));
      const currentNumber = match ? Number(match[1]) : 0;

      return Math.max(highest, currentNumber);
    }, 0) + 1;
  };

  const addNode = (type: NodeType) => {
    const count = getNextNodeNumber(type);

    const newNode: Node = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      x: Math.random() * 400,
      y: Math.random() * 300,
      name: type === 'pc' ? `PC ${count}` : `Router ${count}`,
      ip: '',
      mask: 24,
    };

    setNodes((prev) => [...prev, newNode]);
  };

  const getNetworkAddress = (node: Node) => {
    if (!node.ip) {
      return null;
    }

    return ipToInt(node.ip) & cidrToMaskInt(node.mask);
  };

  const areNodesDirectlyReachable = (fromNode: Node, toNode: Node) => {
    if (!fromNode.ip || !toNode.ip) {
      return {
        ok: false,
        reason: 'Oba uređaja moraju imati IP adresu za prijenos paketa.',
      };
    }

    const sameMask = fromNode.mask === toNode.mask;

    if (!sameMask && fromNode.type === 'pc' && toNode.type === 'pc') {
      return {
        ok: false,
        reason: 'PC uređaji nemaju istu masku pa ne mogu izravno komunicirati.',
      };
    }

    const fromNetwork = getNetworkAddress(fromNode);
    const toNetwork = getNetworkAddress(toNode);
    const sameNetwork = fromNetwork !== null && fromNetwork === toNetwork;

    if (sameNetwork) {
      return {
        ok: true,
        reason: `Uređaji su u istoj mreži (/${fromNode.mask}).`,
      };
    }

    if (fromNode.type === 'router' || toNode.type === 'router') {
      return {
        ok: true,
        reason: 'Router omogućuje prijelaz prema drugoj mreži.',
      };
    }

    return {
      ok: false,
      reason: 'Računala nisu u istoj mreži i između njih nema routera.',
    };
  };

  const buildAdjacencyMap = () => {
    const adjacency = new Map<number, number[]>();

    nodes.forEach((node) => adjacency.set(node.id, []));

    edges.forEach((edge) => {
      adjacency.get(edge.from)?.push(edge.to);
      adjacency.get(edge.to)?.push(edge.from);
    });

    return adjacency;
  };

  const handleMouseDown = (id: number) => {
    setDraggingId(id);

    if (selectedNode === null) {
      setSelectedNode(id);
      return;
    }

    if (selectedNode === id) {
      return;
    }

    const fromNode = nodes.find((n) => n.id === selectedNode);
    const toNode = nodes.find((n) => n.id === id);

    let edgeColor = '#64748b';

    if (fromNode && toNode) {
      const directCheck = areNodesDirectlyReachable(fromNode, toNode);

      if (directCheck.ok) {
        setNetworkMessage(`Poveznica aktivna: ${directCheck.reason}`);
        edgeColor = '#22c55e';
      } else {
        setNetworkMessage(`Poveznica ograničena: ${directCheck.reason}`);
        edgeColor = '#ef4444';
      }
    }

    const edgeExists = edges.some(
      (edge) =>
        (edge.from === selectedNode && edge.to === id) ||
        (edge.from === id && edge.to === selectedNode),
    );

    if (!edgeExists) {
      setEdges((prev) => [
        ...prev,
        { from: selectedNode, to: id, color: edgeColor },
      ]);
    }

    setSelectedNode(null);
  };

  const handleMouseUp = () => {
    setDraggingId(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingId === null) return;

    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();

    let newX = e.clientX - rect.left - 25;
    let newY = e.clientY - rect.top - 25;

    newX = Math.max(0, Math.min(newX, rect.width - 50));
    newY = Math.max(0, Math.min(newY, rect.height - 50));

    setNodes((prev) =>
      prev.map((node) =>
        node.id === draggingId ? { ...node, x: newX, y: newY } : node,
      ),
    );
  };

  const saveIp = () => {
    if (!editingNode) return;

    if (!validateIP(tempIp)) {
      setIpError('Neispravna IP adresa');
      return;
    }

    const cidr = Number(tempMask);
    if (Number.isNaN(cidr) || cidr < 0 || cidr > 32) {
      setIpError('Maska mora biti između 0 i 32');
      return;
    }

    setNodes((prev) =>
      prev.map((n) =>
        n.id === editingNode.id ? { ...n, ip: tempIp, mask: cidr } : n,
      ),
    );

    setEditingNode(null);
    setTempIp('');
    setIpError('');
    setTempMask('24');
  };

  const simulatePacketTransfer = () => {
    const sourceId = Number(sourceNodeId);
    const targetId = Number(destinationNodeId);

    if (!sourceId || !targetId) {
      setSimulationResult({
        status: 'blocked',
        message: 'Odaberite i izvorni i odredišni čvor za simulaciju.',
        path: [],
      });
      return;
    }

    if (sourceId === targetId) {
      setSimulationResult({
        status: 'blocked',
        message: 'Izvor i odredište moraju biti različiti uređaji.',
        path: [sourceId],
      });
      return;
    }

    const sourceNode = nodeMap.get(sourceId);
    const destinationNode = nodeMap.get(targetId);

    if (!sourceNode || !destinationNode) {
      setSimulationResult({
        status: 'blocked',
        message: 'Odabrani uređaj više ne postoji u topologiji.',
        path: [],
      });
      return;
    }

    if (!sourceNode.ip || !destinationNode.ip) {
      setSimulationResult({
        status: 'blocked',
        message: 'I izvorni i odredišni uređaj moraju imati IP adresu.',
        path: [sourceId],
      });
      return;
    }

    const adjacency = buildAdjacencyMap();
    const queue: number[] = [sourceId];
    const visited = new Set<number>([sourceId]);
    const previous = new Map<number, number>();
    let blockedEdge: [number, number] | undefined;
    let blockedReason = '';
    let blockedNodeId = sourceId;

    while (queue.length > 0) {
      const currentId = queue.shift();

      if (currentId === undefined) {
        break;
      }

      if (currentId === targetId) {
        break;
      }

      const currentNode = nodeMap.get(currentId);

      if (!currentNode) {
        continue;
      }

      const neighbors = adjacency.get(currentId) ?? [];

      for (const neighborId of neighbors) {
        if (visited.has(neighborId)) {
          continue;
        }

        const neighborNode = nodeMap.get(neighborId);

        if (!neighborNode) {
          continue;
        }

        if (currentNode.type === 'pc' && currentId !== sourceId) {
          blockedEdge = [currentId, neighborId];
          blockedReason = `${currentNode.name} je PC i ne može prosljeđivati paket dalje.`;
          blockedNodeId = currentId;
          continue;
        }

        const directCheck = areNodesDirectlyReachable(currentNode, neighborNode);

        if (!directCheck.ok) {
          blockedEdge = [currentId, neighborId];
          blockedReason = directCheck.reason;
          blockedNodeId = currentId;
          continue;
        }

        visited.add(neighborId);
        previous.set(neighborId, currentId);
        queue.push(neighborId);
      }
    }

    if (!visited.has(targetId)) {
      const partialPath: number[] = [];
      let current = blockedNodeId;

      partialPath.unshift(current);

      while (previous.has(current)) {
        current = previous.get(current) as number;
        partialPath.unshift(current);
      }

      const readablePartialPath = partialPath
        .map((nodeId) => nodeMap.get(nodeId)?.name ?? `Čvor ${nodeId}`)
        .join(' -> ');

      setSimulationResult({
        status: 'blocked',
        message:
          blockedReason
            ? `Prijenos je zaustavljen na putanji ${readablePartialPath}: ${blockedReason}`
            : 'Nije pronađena dostupna ruta između odabranih uređaja.',
        path: partialPath.length > 0 ? partialPath : [sourceId],
        blockedEdge,
      });
      return;
    }

    const path: number[] = [];
    let current = targetId;

    path.unshift(current);

    while (previous.has(current)) {
      current = previous.get(current) as number;
      path.unshift(current);
    }

    const readablePath = path
      .map((nodeId) => nodeMap.get(nodeId)?.name ?? `Čvor ${nodeId}`)
      .join(' -> ');

    setSimulationResult({
      status: 'success',
      message: `Paket uspješno putuje rutom: ${readablePath}`,
      path,
    });
    setPacketAnimation(DEFAULT_PACKET_ANIMATION);
  };

  const resetSimulation = () => {
    setSourceNodeId('');
    setDestinationNodeId('');
    setSimulationResult({
      status: 'idle',
      message: 'Odaberite izvor i odredište pa pokrenite simulaciju prijenosa.',
      path: [],
    });
    setPacketAnimation(DEFAULT_PACKET_ANIMATION);
  };

  const clearStoredTopology = () => {
    setNodes([]);
    setEdges([]);
    setSelectedNode(null);
    setHoveredNode(null);
    setEditingNode(null);
    setSourceNodeId('');
    setDestinationNodeId('');
    setNetworkMessage('');
    setIpError('');
    setTempIp('');
    setTempMask('24');
    setSimulationResult({
      status: 'idle',
      message: 'Topologija je obrisana. Dodajte uređaje za novu simulaciju.',
      path: [],
    });
    setPacketAnimation(DEFAULT_PACKET_ANIMATION);
    window.localStorage.removeItem(TOPOLOGY_STORAGE_KEY);
    setStorageMessage('Topologija i lokalna pohrana su obrisane.');
  };

  return (
    <div>
      <h2>Mrežna topologija</h2>

      <div className="topology-help">
        <h3>Kratke upute</h3>
        <p>
          Dodajte uređaje, kliknite jedan pa drugi za povezivanje, a dvoklikom
          postavite IP adresu i masku. Desni klik briše odabrani uređaj i sve
          njegove veze.
        </p>
        <p>
          Nakon toga odaberite izvor i odredište te pokrenite simulaciju kako
          biste vidjeli putanju paketa ili mjesto blokade.
        </p>
      </div>

      <div className="topology-legend">
        <h3>Legenda</h3>
        <div className="legend-grid">
          <div className="legend-item">
            <span className="legend-icon">💻</span>
            <span>PC uređaj</span>
          </div>
          <div className="legend-item">
            <span className="legend-icon">📡</span>
            <span>Router</span>
          </div>
          <div className="legend-item">
            <span className="legend-line legend-line-active" />
            <span>Aktivna poveznica</span>
          </div>
          <div className="legend-item">
            <span className="legend-line legend-line-path" />
            <span>Putanja paketa</span>
          </div>
          <div className="legend-item">
            <span className="legend-line legend-line-blocked" />
            <span>Blokirana ruta</span>
          </div>
          <div className="legend-item">
            <span className="legend-packet" />
            <span>Paket u prijenosu</span>
          </div>
        </div>
      </div>

      <div className="topology-toolbar">
        <button onClick={() => addNode('pc')}>Dodaj PC</button>
        <button
          onClick={() => addNode('router')}
          style={{ marginLeft: '10px' }}
        >
          Dodaj Router
        </button>
        <button
          onClick={clearStoredTopology}
          className="secondary-button"
          style={{ marginLeft: '10px' }}
        >
          Obriši topologiju
        </button>
      </div>

      {storageMessage && <div className="storage-message">{storageMessage}</div>}

      <div className="simulation-panel">
        <h3>Simulacija paketa</h3>
        <p className="simulation-description">
          Odaberite izvorni i odredišni uređaj kako biste prikazali putanju
          paketa kroz mrežu.
        </p>

        <div className="simulation-controls">
          <div>
            <label>Izvor</label>
            <select
              value={sourceNodeId}
              onChange={(e) => setSourceNodeId(e.target.value)}
              className="topology-select"
            >
              <option value="">Odaberite uređaj</option>
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Odredište</label>
            <select
              value={destinationNodeId}
              onChange={(e) => setDestinationNodeId(e.target.value)}
              className="topology-select"
            >
              <option value="">Odaberite uređaj</option>
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.name}
                </option>
              ))}
            </select>
          </div>

          <div className="simulation-actions">
            <button onClick={simulatePacketTransfer}>Pokreni simulaciju</button>
            <button onClick={resetSimulation} className="secondary-button">
              Očisti
            </button>
          </div>
        </div>

        <div
          className={`simulation-status simulation-status-${simulationResult.status}`}
        >
          {simulationResult.message}
        </div>

        {simulationResult.status === 'success' && packetAnimation.visible && (
          <div className="packet-status">
            {packetAnimation.delivered
              ? 'Paket je stigao na odredište.'
              : `Paket putuje: ${packetAnimation.fromName} -> ${packetAnimation.toName} (${packetAnimation.progress}%)`}
          </div>
        )}
      </div>

      <div
        className="topology-canvas"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <svg className="edges-layer">
          {edges.map((edge, index) => {
            const fromNode = nodes.find((n) => n.id === edge.from);
            const toNode = nodes.find((n) => n.id === edge.to);

            if (!fromNode || !toNode) return null;

            const segmentKey = [edge.from, edge.to]
              .sort((a, b) => a - b)
              .join('-');

            const isPathSegment = pathSegments.has(segmentKey);
            const isBlockedSegment = blockedSegment === segmentKey;

            return (
              <line
                key={index}
                x1={fromNode.x + 25}
                y1={fromNode.y + 25}
                x2={toNode.x + 25}
                y2={toNode.y + 25}
                stroke={
                  isBlockedSegment
                    ? '#dc2626'
                    : isPathSegment
                      ? '#2563eb'
                      : edge.color
                }
                strokeWidth={isPathSegment || isBlockedSegment ? '4' : '2'}
                strokeDasharray={isBlockedSegment ? '8 6' : undefined}
              />
            );
          })}
        </svg>

        {simulationResult.status === 'success' && packetAnimation.visible && (
          <div
            className={`packet-marker ${packetAnimation.delivered ? 'delivered' : ''}`}
            style={{
              left: packetAnimation.x,
              top: packetAnimation.y,
            }}
          >
            <span className="packet-marker-core" />
          </div>
        )}

        {nodes.map((node) => {
          const isInActivePath = simulationResult.path.includes(node.id);

          return (
            <div
              key={node.id}
              className={`node ${node.type} ${
                selectedNode === node.id ? 'selected' : ''
              } ${isInActivePath ? 'packet-active' : ''}`}
              style={{
                left: node.x,
                top: node.y,
              }}
              onMouseDown={() => handleMouseDown(node.id)}
              onDoubleClick={() => {
                setEditingNode(node);
                setTempIp(node.ip);
                setTempMask(String(node.mask));
                setIpError('');
              }}
              onMouseEnter={() => setHoveredNode(node)}
              onMouseLeave={() => setHoveredNode(null)}
              onContextMenu={(e) => {
                e.preventDefault();

                if (hoveredNode?.id === node.id) {
                  setHoveredNode(null);
                }

                setNodes((prev) => prev.filter((n) => n.id !== node.id));
                setEdges((prev) =>
                  prev.filter(
                    (edge) => edge.from !== node.id && edge.to !== node.id,
                  ),
                );

                if (selectedNode === node.id) {
                  setSelectedNode(null);
                }

                if (sourceNodeId === String(node.id)) {
                  setSourceNodeId('');
                }

                if (destinationNodeId === String(node.id)) {
                  setDestinationNodeId('');
                }

                setSimulationResult({
                  status: 'idle',
                  message:
                    'Topologija je promijenjena. Pokrenite simulaciju ponovno.',
                  path: [],
                });
              }}
            >
              {node.type === 'pc' ? '💻' : '📡'}
            </div>
          );
        })}

        {hoveredNode && (
          <div
            className="tooltip"
            style={{
              position: 'absolute',
              left: hoveredNode.x + 60,
              top: hoveredNode.y - 20,
            }}
          >
            <strong>{hoveredNode.name}</strong>
            <br />
            Tip: {hoveredNode.type.toUpperCase()}
            <br />
            IP: {hoveredNode.ip || 'nije postavljen'} /{hoveredNode.mask}
          </div>
        )}

        {editingNode && (
          <div className="ip-modal">
            <h3>Postavi mrežne podatke</h3>
            <p className="modal-description">
              Unesite IP adresu i subnet masku (CIDR) za odabrani uređaj.
            </p>
            <label>IP adresa</label>
            <input
              type="text"
              value={tempIp}
              onChange={(e) => {
                setTempIp(e.target.value);
                if (ipError) setIpError('');
              }}
              placeholder="npr. 192.168.1.1"
              className={`ip-input ${ipError ? 'invalid' : ''}`}
            />
            {ipError && <div className="ip-error">{ipError}</div>}
            <label>Subnet maska (CIDR)</label>
            <input
              type="number"
              value={tempMask}
              onChange={(e) => setTempMask(e.target.value)}
              placeholder="CIDR (npr 24)"
              className="ip-input"
              min="0"
              max="32"
            />

            <div className="ip-modal-buttons">
              <button onClick={saveIp}>Spremi</button>
              <button
                onClick={() => {
                  setEditingNode(null);
                  setTempIp('');
                }}
              >
                Odustani
              </button>
            </div>
          </div>
        )}
      </div>

      {networkMessage && (
        <div className="network-message">
          {networkMessage}
        </div>
      )}

      <div className="subnet-panel">
        <h3>Prepoznate podmreže</h3>
        {subnetSummaries.length === 0 ? (
          <p className="subnet-empty">
            Podmreže će se prikazati nakon što uređajima dodijelite IP adresu i masku.
          </p>
        ) : (
          <div className="subnet-grid">
            {subnetSummaries.map((subnet) => (
              <div key={subnet.key} className="subnet-card">
                <div className="subnet-title">{subnet.networkAddress}/{subnet.cidr}</div>
                <div className="subnet-members">
                  Članovi: {subnet.members.join(', ')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Topology;
