import { useState, useEffect } from "react";
import ReactFlow, { Background, Controls } from "reactflow";
import "reactflow/dist/style.css";
import API from "./api";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [nodes, setNodes] = useState([]);

  // ✅ Responsive node layout
  useEffect(() => {
    const isMobile = window.innerWidth < 768;

    setNodes([
      {
        id: "input",
        position: isMobile ? { x: 40, y: 120 } : { x: 120, y: 220 },
        data: {
          label: (
            <div className="flow-node">
              <h4 className="node-title">Prompt</h4>
              <textarea
                className="node-textarea"
                placeholder="Type your prompt here..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>
          ),
        },
      },
      {
        id: "output",
        position: isMobile ? { x: 40, y: 340 } : { x: 480, y: 220 },
        data: {
          label: (
            <div className="flow-node">
              <h4 className="node-title">AI Response</h4>
              <div className="node-result">
                {loading ? "Thinking..." : result || "Result will appear here"}
              </div>
            </div>
          ),
        },
      },
    ]);
  }, [prompt, result, loading]);

  const edges = [
    {
      id: "e1-2",
      source: "input",
      target: "output",
      animated: true,
      style: { stroke: "#6366f1", strokeWidth: 2 },
    },
  ];

  const runFlow = async () => {
    if (!prompt.trim()) return alert("Please enter a prompt");

    setLoading(true);
    try {
      const res = await API.post("/api/ask-ai", { prompt });
      setResult(res.data.answer);
    } catch {
      alert("Failed to get AI response");
    }
    setLoading(false);
  };

  const saveFlow = async () => {
    if (!result) return alert("Run the flow first");
    await API.post("/api/save", { prompt, response: result });
    alert("Saved to MongoDB");
  };

  return (
    <div className="app-root">
      {/* Header */}
      <header className="app-header">
        <h2>MERN AI Flow Builder</h2>
        <div className="header-actions">
          <button className="btn-primary" onClick={runFlow}>
            {loading ? "Running..." : "Run Flow"}
          </button>
          <button className="btn-secondary" onClick={saveFlow}>
            Save
          </button>
        </div>
      </header>

      {/* Flow */}
      <main className="flow-container">
        <ReactFlow nodes={nodes} edges={edges} fitView>
          <Background gap={18} color="#1e293b" />
          <Controls />
        </ReactFlow>
      </main>
    </div>
  );
}
