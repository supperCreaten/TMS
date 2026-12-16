-- 货物均已送达、尚未全部客户确认的订单：运输中/已签收 → 待客户确认
UPDATE tms_order o
SET o.order_status = 'pending_confirm',
    o.update_time = NOW()
WHERE o.is_del = '0'
  AND o.order_status IN ('in_transit', 'signed')
  AND EXISTS (
    SELECT 1 FROM tms_order_cargo c
    WHERE c.order_id = o.order_id AND c.is_del = '0'
  )
  AND NOT EXISTS (
    SELECT 1 FROM tms_order_cargo c
    WHERE c.order_id = o.order_id AND c.is_del = '0'
      AND IFNULL(c.receive_status, 'pending') = 'pending'
  )
  AND EXISTS (
    SELECT 1 FROM tms_order_cargo c
    WHERE c.order_id = o.order_id AND c.is_del = '0'
      AND IFNULL(c.receive_status, 'pending') <> 'confirmed'
  );
