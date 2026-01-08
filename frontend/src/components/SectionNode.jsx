import { memo } from "react";

const SectionNode = memo(function SectionNode({ data }) {
  const getIcon = (type) => {
    const icons = {
      explanation: "📖",
      code: "💻",
      html: "🌐",
      css: "🎨",
      quote: "💬",
      default: "📄",
    };
    return icons[type] || icons.default;
  };

  const getColor = (type) => {
    const colors = {
      explanation: "rgba(59, 130, 246, 0.4)",
      code: "rgba(139, 92, 246, 0.4)",
      html: "rgba(236, 72, 153, 0.4)",
      css: "rgba(251, 146, 60, 0.4)",
      quote: "rgba(16, 185, 129, 0.4)",
      default: "rgba(99, 102, 241, 0.4)",
    };
    return colors[type] || colors.default;
  };

  const type = data.type || "default";
  const borderColor = getColor(type);

  return (
    <div 
      className="custom-node section-node" 
      style={{ borderColor }}
    >
      <div className="node-icon" style={{ background: borderColor.replace("0.4", "0.15") }}>
        {getIcon(type)}
      </div>
      <div className="node-content">
        <div className="section-header">
          <span className="section-type-badge">{type}</span>
          <h4 className="node-title">{data.label || "Section"}</h4>
        </div>
        <div className="section-content">
          <div className="result-text">{data.content}</div>
        </div>
      </div>
    </div>
  );
});

export default SectionNode;
