-- 运单只保留 order_id、driver_id 作为业务关联；删除冗余展示字段
ALTER TABLE `tms_tabulation`
  ADD COLUMN `driver_id` bigint DEFAULT NULL COMMENT '执行司机档案ID(tms_driver.driver_id)' AFTER `order_id`;

-- 旧库从 user_id 迁移
UPDATE `tms_tabulation` t
INNER JOIN `tms_driver` d ON d.user_id = t.user_id AND d.is_del = '0'
SET t.driver_id = d.driver_id
WHERE t.driver_id IS NULL AND t.user_id IS NOT NULL;

UPDATE `tms_tabulation` t
INNER JOIN `tms_driver` d ON d.driver_id = CAST(t.vehicle_id AS UNSIGNED) AND d.is_del = '0'
SET t.driver_id = d.driver_id
WHERE t.driver_id IS NULL AND t.vehicle_id IS NOT NULL AND t.vehicle_id REGEXP '^[0-9]+$';

ALTER TABLE `tms_tabulation`
  DROP INDEX `idx_tabulation_user`,
  ADD INDEX `idx_tabulation_driver` (`driver_id`);

ALTER TABLE `tms_tabulation`
  DROP COLUMN `user_id`,
  DROP COLUMN `driver_name`,
  DROP COLUMN `driver_phone`,
  DROP COLUMN `plate_no`,
  DROP COLUMN `vehicle_id`,
  DROP COLUMN `order_no`;
