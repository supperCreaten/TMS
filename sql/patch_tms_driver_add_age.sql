-- 司机表增加年龄字段
SET NAMES utf8mb4;

ALTER TABLE `tms_driver`
  ADD COLUMN `age` int DEFAULT NULL COMMENT '年龄' AFTER `gender`;
