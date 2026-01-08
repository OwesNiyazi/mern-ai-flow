import { memo } from "react";

const InputNode = memo(function InputNode({ data }) {
  return (
    <div className="custom-node input-node">
      <div className="node-icon">📝</div>
      <div className="node-content">
        <h4 className="node-title">Input Prompt</h4>
        {data.label}
      </div>
    </div>
  );
});

export default InputNode;
