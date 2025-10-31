// @ts-nocheck
import React, { useEffect, useState } from 'react';
import ReactFlow from 'react-flow-renderer';
import './CanvasView.css';

/**
 * CanvasView: board-style canvas where user can position note-nodes and save layout
 * - loads existing layout from main (graphLoadLayout)
 * - saves layout via graphSaveLayout
 */

const CanvasView = () => {
 const [nodes, setNodes] = useState([] as any[]);
 const [edges, setEdges] = useState([] as any[]);
 const [layoutName, setLayoutName] = useState('default');

 useEffect(() => {
 (async () => {
 const gRes = await (window as any).api.graphGet();
 if (gRes?.ok) {
 const g = gRes.graph;
 // convert to simple flow nodes
 const nodes = g.nodes.map((n: any, i: number) => ({
 id: n.id,
 position: { x: (i %6) *200 +20, y: Math.floor(i /6) *140 +20 },
 data: { label: n.title },
 }));
 const edges = g.edges.map((e: any, i: number) => ({ id: `e${i}`, source: e.source, target: e.target }));
 setNodes(nodes);
 setEdges(edges);
 }
 })();
 }, []);

 const handleSaveLayout = async () => {
 const layout = { nodes, edges };
 const res = await (window as any).api.graphSaveLayout(layoutName, layout);
 if (res?.ok) alert('Layout gespeichert');
 else alert('Fehler beim Speichern');
 };

 return (
 <div className="canvas-wrapper">
 <div className="canvas-toolbar">
 <input value={layoutName} onChange={e => setLayoutName(e.target.value)} />
 <button onClick={handleSaveLayout}>Layout speichern</button>
 </div>
 <div style={{ height: '75vh', width: '100%' }}>
 <ReactFlow nodes={nodes} edges={edges}>
 </ReactFlow>
 </div>
 </div>
 );
};

export default CanvasView;