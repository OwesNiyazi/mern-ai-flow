import { useState } from "react";
import ReactFlow, { Background, Controls } from "reactflow";
import "reactflow/dist/style.css";
import axios from "axios";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const nodes = [
    {
      id: "input",
      position: { x: 150, y: 200 },
      data: {
        label: (
          <div style={styles.node}>
            <h4 style={styles.title}>Prompt</h4>
            <textarea
              placeholder="Type your prompt here..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              style={styles.textarea}
            />
          </div>
        ),
      },
    },
    {
      id: "output",
      position: { x: 500, y: 200 },
      data: {
        label: (
          <div style={styles.node}>
            <h4 style={styles.title}>AI Response</h4>
            <div style={styles.result}>
              {loading ? "Thinking..." : result || "Result will appear here"}
            </div>
          </div>
        ),
      },
    },
  ];

  const edges = [
    {
      id: "e1-2",
      source: "input",
      target: "output",
      animated: true,
      style: { stroke: "#4f46e5" },
    },
  ];

  const runFlow = async () => {
    if (!prompt.trim()) return alert("Please enter a prompt");

    setLoading(true);
    try {
      const res = await axios.post(
        "http://localhost:5000/api/ask-ai",
        { prompt }
      );
      setResult(res.data.answer);
    } catch (err) {
      alert("Failed to get AI response");
    }
    setLoading(false);
  };

  const saveFlow = async () => {
    if (!result) return alert("Run the flow first");

    await axios.post("http://localhost:5000/api/save", {
      prompt,
      response: result,
    });

    alert("Saved to MongoDB");
  };

  return (
    <div style={{ height: "100vh", background: "#0f172a" }}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>MERN AI Flow Builder</h2>
        <div>
          <button onClick={runFlow} style={styles.primaryBtn}>
            {loading ? "Running..." : "Run Flow"}
          </button>
          <button onClick={saveFlow} style={styles.secondaryBtn}>
            Save
          </button>
        </div>
      </div>

      {/* Flow Canvas */}
      <ReactFlow nodes={nodes} edges={edges} fitView>
        <Background gap={16} color="#1e293b" />
        <Controls />
      </ReactFlow>
    </div>
  );
}

/* ================== STYLES ================== */

const styles = {
  header: {
    
    height: 60,
    background: "#020617",
    color: "#e5e7eb",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 20px",
    borderBottom: "1px solid #1e293b",
  },
  node: {
    width: 260,
    padding: 12,
    background: "#020617",
    color: "#e5e7eb",
    borderRadius: 10,
    border: "1px solid #1e293b",
    boxShadow: "0 10px 25px rgba(0,0,0,0.4)",
  },
  title: {
    margin: "0 0 8px",
    fontSize: 14,
    color: "#93c5fd",
  },
  textarea: {
    width: "100%",
    height: 80,
    background: "#020617",
    color: "#e5e7eb",
    border: "1px solid #334155",
    borderRadius: 6,
    padding: 8,
    resize: "none",
  },
  result: {
    minHeight: 80,
    fontSize: 14,
    color: "#e5e7eb",
    whiteSpace: "pre-wrap",
  },
  primaryBtn: {
    background: "#4f46e5",
    color: "#fff",
    border: "none",
    padding: "8px 14px",
    borderRadius: 6,
    marginRight: 10,
    cursor: "pointer",
  },
  secondaryBtn: {
    background: "#020617",
    color: "#e5e7eb",
    border: "1px solid #334155",
    padding: "8px 14px",
    borderRadius: 6,
    cursor: "pointer",
  },
};
