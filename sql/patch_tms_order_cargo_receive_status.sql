-- 订单货物到货/客户确认状态（客户侧按货物确认，不暴露运单）
ALTER TABLE `tms_order_cargo`
  ADD COLUMN `receive_status` varchar(20) NOT NULL DEFAULT 'pending'
    COMMENT '到货确认状态 pending未到货 delivered已送达待确认 confirmed客户已确认' AFTER `req_vehicle_length`,
  ADD COLUMN `delivered_time` datetime DEFAULT NULL COMMENT '司机送达时间' AFTER `receive_status`,
  ADD COLUMN `confirmed_time` datetime DEFAULT NULL COMMENT '客户确认收货时间' AFTER `delivered_time`;
