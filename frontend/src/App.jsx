import { useState, useEffect, useMemo } from "react";
import ReactFlow, { Background, Controls, useNodesState, useEdgesState } from "reactflow";
import "reactflow/dist/style.css";
import API from "./api";
import InputNode from "./components/InputNode";
import ProcessingNode from "./components/ProcessingNode";
import OutputNode from "./components/OutputNode";
import SectionNode from "./components/SectionNode";

const nodeTypes = {
  input: InputNode,
  processing: ProcessingNode,
  output: OutputNode,
  section: SectionNode,
};

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const defaultEdgeOptions = useMemo(
    () => ({
      type: "smoothstep",
      style: { stroke: "#60a5fa", strokeWidth: 3 },
    }),
    []
  );

  // Helper function to parse response into sections (frontend fallback)
  const parseResponseIntoSections = (response) => {
    const sections = [];
    let cleanResponse = response.replace(/\[\/?s\]/g, "").trim();
    
    // Try numbered sections
    let matches = cleanResponse.match(/(\d+\.\s+[^\n]+(?:\n(?!\d+\.)[^\n]+)*)/g);
    
    if (matches && matches.length > 1) {
      matches.forEach((match, index) => {
        const content = match.replace(/^\d+\.\s*/, "").trim();
        if (content.length > 10) {
          sections.push({
            type: "explanation",
            label: `Section ${index + 1}`,
            content: content,
          });
        }
      });
    } else {
      // Try bullet points
      matches = cleanResponse.match(/([-•]\s+[^\n]+(?:\n(?![-•])[^\n]+)*)/g);
      
      if (matches && matches.length > 1) {
        matches.forEach((match, index) => {
          const content = match.replace(/^[-•]\s*/, "").trim();
          if (content.length > 10) {
            sections.push({
              type: "explanation",
              label: `Point ${index + 1}`,
              content: content,
            });
          }
        });
      } else {
        // Split by paragraphs
        const paragraphs = cleanResponse.split(/\n\n+/).filter(p => p.trim().length > 20);
        
        if (paragraphs.length > 1) {
          paragraphs.forEach((para, index) => {
            sections.push({
              type: "explanation",
              label: `Part ${index + 1}`,
              content: para.trim(),
            });
          });
        } else {
          // Single section
          sections.push({
            type: "explanation",
            label: "Response",
            content: cleanResponse,
          });
        }
      }
    }
    
    return sections.slice(0, 8); // Limit to 8 sections
  };

  // Generate nodes with proper flow structure
  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    const startX = isMobile ? 20 : 120;
    const centerY = isMobile ? 220 : 260;
    const processingX = isMobile ? 20 : 360;
    const outputStartX = isMobile ? 20 : 620;

    const newNodes = [
      {
        id: "input",
        type: "input",
        position: { x: startX, y: centerY },
        data: {
          label: (
            <div className="input-content">
              <textarea
                className="node-textarea"
                placeholder="Enter your prompt here..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={loading}
              />
            </div>
          ),
        },
      },
      {
        id: "processing",
        type: "processing",
        position: { x: processingX, y: centerY },
        data: {
          loading: loading,
        },
      },
    ];

    const newEdges = [
      {
        id: "e-input-processing",
        source: "input",
        target: "processing",
        animated: loading,
        style: { 
          stroke: loading ? "#60a5fa" : "#93c5fd", 
          strokeWidth: 3,
          strokeDasharray: loading ? "0" : "6 6",
        },
        label: loading ? "Processing..." : "Ready",
        labelStyle: { fill: "#e5e7eb", fontWeight: 600 },
      },
    ];

    // Add section nodes if we have sections
    if (sections.length > 0) {
      const sectionRows = Math.ceil(sections.length / 2);
      const sectionSpacing = 260;
      const rowSpacing = 200;

      sections.forEach((section, index) => {
        const row = Math.floor(index / 2);
        const col = index % 2;
        const sectionX = outputStartX + col * sectionSpacing;
        const sectionY = centerY - ((sectionRows - 1) * rowSpacing) / 2 + row * rowSpacing;

        newNodes.push({
          id: `section-${index}`,
          type: "section",
          position: { x: sectionX, y: sectionY },
          data: {
            type: section.type || "explanation",
            label: section.label || `Section ${index + 1}`,
            content: section.content,
          },
        });

        // Connect processing to each section (fan-out)
        newEdges.push({
          id: `e-processing-section-${index}`,
          source: "processing",
          target: `section-${index}`,
          animated: true,
          style: { 
            stroke: "#ef4444", 
            strokeWidth: 2.5,
          },
          label: "Generated",
          labelStyle: { fill: "#e5e7eb", fontWeight: 600 },
        });
      });
    } else if (result && !loading) {
      // Fallback: single output node if no sections
      newNodes.push({
        id: "output",
        type: "output",
        position: { x: outputStartX, y: centerY },
        data: {
          label: (
            <div className="output-content">
              <div className="node-result">
                {result.startsWith("Error:") ? (
                  <div className="error-text">{result}</div>
                ) : (
                  <div className="result-text">{result}</div>
                )}
              </div>
            </div>
          ),
        },
      });

      newEdges.push({
        id: "e-processing-output",
        source: "processing",
        target: "output",
        animated: true,
        style: { 
          stroke: "#ef4444", 
          strokeWidth: 3,
        },
        label: "Complete",
        labelStyle: { fill: "#e5e7eb", fontWeight: 600 },
      });
    } else if (!result && !loading) {
      // Empty state
      newNodes.push({
        id: "output",
        type: "output",
        position: { x: outputStartX, y: centerY },
        data: {
          label: (
            <div className="output-content">
              <div className="node-result">
                <div className="empty-state">
                  <span>💡</span>
                  <p>Your AI response will appear here</p>
                </div>
              </div>
            </div>
          ),
        },
      });

      newEdges.push({
        id: "e-processing-output",
        source: "processing",
        target: "output",
        animated: false,
        style: { 
          stroke: "#9ca3af", 
          strokeWidth: 3,
          strokeDasharray: "6 6",
        },
        label: "Pending",
        labelStyle: { fill: "#e5e7eb", fontWeight: 600 },
      });
    }

    setNodes(newNodes);
    setEdges(newEdges);
  }, [prompt, result, sections, loading, setNodes, setEdges]);

  const runFlow = async () => {
    if (!prompt.trim()) {
      alert("Please enter a prompt");
      return;
    }

    setLoading(true);
    setResult(""); // Clear previous result
    setSections([]); // Clear previous sections
    
    try {
      const res = await API.post("/api/ask-ai", { prompt });
      if (res.data.answer) {
        setResult(res.data.answer);
        // Use sections if available, otherwise parse the answer
        if (res.data.sections && res.data.sections.length > 0) {
          setSections(res.data.sections);
        } else {
          // Parse answer into sections on frontend
          const parsedSections = parseResponseIntoSections(res.data.answer);
          setSections(parsedSections);
        }
      } else {
        throw new Error("No answer received");
      }
    } catch (error) {
      setResult(`Error: ${error.response?.data?.error || error.message || "Failed to get AI response"}`);
      setSections([]);
    } finally {
      setLoading(false);
    }
  };

  const saveFlow = async () => {
    if (!result || result.startsWith("Error:")) {
      alert("Please run the flow successfully first");
      return;
    }
    
    try {
      const dataToSave = sections.length > 0 ? { sections } : result;
      await API.post("/api/save", { prompt, response: dataToSave });
      alert("✅ Saved to MongoDB successfully!");
    } catch (error) {
      alert(`Failed to save: ${error.response?.data?.error || error.message}`);
    }
  };

  const clearFlow = () => {
    setPrompt("");
    setResult("");
    setSections([]);
    setLoading(false);
  };

  return (
    <div className="app-root">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="logo-icon">⚡</div>
          <div>
            <h1 className="app-title">AI Flow Builder</h1>
            <p className="app-subtitle">Visual AI Workflow Designer</p>
          </div>
        </div>
        <div className="header-actions">
          <button 
            className="btn-secondary" 
            onClick={clearFlow}
            disabled={loading}
            title="Clear flow"
          >
            🗑️ Clear
          </button>
          <button 
            className="btn-secondary" 
            onClick={saveFlow}
            disabled={(!result && sections.length === 0) || loading || result.startsWith("Error:")}
            title="Save to database"
          >
            💾 Save
          </button>
          <button 
            className="btn-primary" 
            onClick={runFlow}
            disabled={loading || !prompt.trim()}
          >
            {loading ? (
              <>
                <span className="btn-spinner"></span>
                Processing...
              </>
            ) : (
              <>
                ▶️ Run Flow
              </>
            )}
          </button>
        </div>
      </header>

      {/* Flow */}
      <main className="flow-container">
        <ReactFlow 
          nodes={nodes} 
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          fitView
          minZoom={0.3}
          maxZoom={1.5}
          defaultViewport={{ x: 0, y: 0, zoom: 0.9 }}
        >
          <Background 
            gap={24} 
            size={1}
            color="#1e293b"
            variant="dots"
          />
          <Controls 
            showInteractive={false}
            position="bottom-right"
          />
        </ReactFlow>
      </main>
    </div>
  );
}
