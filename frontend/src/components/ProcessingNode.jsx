import { memo } from "react";

const ProcessingNode = memo(function ProcessingNode({ data }) {
  return (
    <div className={`custom-node processing-node ${data.loading ? "processing" : ""}`}>
      <div className="node-icon">
        {data.loading ? "⚙️" : "🔗"}
      </div>
      <div className="node-content">
        <h4 className="node-title">API Processing</h4>
        <div className="node-status">
          {data.loading ? (
            <div className="loading-indicator">
              <span className="spinner"></span>
              <span>Processing...</span>
            </div>
          ) : (
            <span className="status-text">Ready</span>
          )}
        </div>
      </div>
    </div>
  );
});

export default ProcessingNode;
