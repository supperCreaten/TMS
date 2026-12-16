-- 司机已送达、客户尚未全部确认的运单：已签收 → 待客户确认
UPDATE tms_tabulation t
SET t.waybill_status = 'pending_confirm',
    t.update_time = NOW()
WHERE t.is_del = '0'
  AND t.waybill_status = 'signed'
  AND EXISTS (
    SELECT 1
    FROM tms_order_cargo c
    WHERE c.waybill_id = t.waybill_id
      AND c.is_del = '0'
      AND IFNULL(c.receive_status, 'pending') <> 'confirmed'
  );
