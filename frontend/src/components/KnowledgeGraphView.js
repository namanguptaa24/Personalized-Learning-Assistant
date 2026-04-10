import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import ForceGraph2D from 'react-force-graph-2d';
import { toast } from 'sonner';

export default function KnowledgeGraphView({ documentId }) {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGraph();
  }, [documentId]);

  const fetchGraph = async () => {
    try {
      const response = await axios.get(`${API}/knowledge-graph/${documentId}`);
      
      // Transform data for react-force-graph
      const nodes = response.data.nodes.map(node => ({
        id: node.id,
        name: node.name,
        type: node.type,
        description: node.description,
        val: 20
      }));

      const links = response.data.links.map(link => ({
        source: link.source,
        target: link.target,
        label: link.relationship
      }));

      setGraphData({ nodes, links });
    } catch (error) {
      toast.error('Failed to load knowledge graph');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[400px] text-slate-400">
        Loading knowledge graph...
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-[400px] text-slate-400">
        No graph data available
      </div>
    );
  }

  return (
    <div className="h-[500px] rounded-lg overflow-hidden bg-slate-950/50">
      <ForceGraph2D
        graphData={graphData}
        nodeLabel="name"
        nodeColor={(node) => {
          const colors = {
            concept: '#7C3AED',
            document: '#3B82F6',
            topic: '#06B6D4'
          };
          return colors[node.type] || '#94A3B8';
        }}
        nodeCanvasObject={(node, ctx, globalScale) => {
          const label = node.name;
          const fontSize = 12 / globalScale;
          ctx.font = `${fontSize}px Sans-Serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          // Draw circle
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.val / 2, 0, 2 * Math.PI, false);
          ctx.fillStyle = node.color || '#7C3AED';
          ctx.fill();
          
          // Draw label
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(label, node.x, node.y + node.val / 2 + 10);
        }}
        linkLabel="label"
        linkColor={() => 'rgba(148, 163, 184, 0.3)'}
        linkWidth={1}
        linkDirectionalParticles={2}
        linkDirectionalParticleWidth={2}
        backgroundColor="transparent"
        onNodeClick={(node) => {
          toast.info(`${node.name}: ${node.description}`);
        }}
      />
    </div>
  );
}
