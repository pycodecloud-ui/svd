// @ts-nocheck
import React, { useEffect, useState, useCallback } from 'react';
import ReactFlow from 'react-flow-renderer';
import './GraphView.css';

/**
 * GraphView: uses react-flow to render nodes/edges.
 * - nodes are notes (id, title)
 * - edges are wikilinks/mdlinks
 *
 * Note: install react-flow-renderer in your renderer:
 * npm install react-flow-renderer
 */

const GraphView = () => {
  const [nodes, setNodes] = useState([] as any[]);
  const [edges, setEdges] = useState([] as any[]);
  const [loading, setLoading] = useState(true);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    const res = await (window as any).api.graphGet();
    if (res?.ok) {
      const g = res.graph;
      const rfNodes = g.nodes.map((n: any, i: number) => ({
        id: n.id,
        type: 'default',
        position: { x: (i % 10) * 150 + 20, y: Math.floor(i / 10) * 120 + 20 },
        data: { label: n.title, id: n.id, title: n.title },
      }));
      const rfEdges = g.edges.filter((e: any) => e.source && e.target).map((e: any, i: number) => ({ id: `e${i}`, source: e.source, target: e.target }));
      setNodes(rfNodes);
      setEdges(rfEdges);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadGraph(); }, [loadGraph]);

  const onNodeDoubleClick = async (event: any, node: any) => { console.log('Open note:', node.data?.id); };

  return (
    <div style={{ height: '80vh', width: '100%', background: 'var(--panel, #111)' }}>
      {loading ? (<div>Graph lädt…</div>) : (
        <ReactFlow nodes={nodes} edges={edges} onNodeDoubleClick={onNodeDoubleClick}>
        </ReactFlow>
      )}
    </div>
  );
};

export default GraphView;