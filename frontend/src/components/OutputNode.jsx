import { memo } from "react";

const OutputNode = memo(function OutputNode({ data }) {
  return (
    <div className="custom-node output-node">
      <div className="node-icon">✨</div>
      <div className="node-content">
        <h4 className="node-title">AI Response</h4>
        {data.label}
      </div>
    </div>
  );
});

export default OutputNode;
