import React from "react";
import { Tag, Tooltip } from "antd";

// Marks anything that came from delivery management
const DeliveryTag: React.FC<{ orderNos?: (string | null | undefined)[] }> = ({
  orderNos = [],
}) => {
  const list = orderNos.filter(Boolean) as string[];
  if (!list.length) return null;
  const tag = (
    <Tag color="purple" className="!m-0 !text-[10px] whitespace-nowrap">
      Delivery · {list.length === 1 ? list[0] : `${list.length} orders`}
    </Tag>
  );
  return list.length === 1 ? tag : <Tooltip title={list.join(", ")}>{tag}</Tooltip>;
};

export default DeliveryTag;
