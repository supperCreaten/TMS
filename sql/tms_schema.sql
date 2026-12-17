-- TMS 建表脚本（由当前库导出）
-- 仅含 CREATE TABLE / 结构，不含业务数据
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: tms
-- ------------------------------------------------------
-- Server version	8.0.43

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `sys_dept`
--

DROP TABLE IF EXISTS `sys_dept`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_dept` (
  `dept_id` int NOT NULL AUTO_INCREMENT COMMENT '部门id',
  `dept_name` varchar(255) NOT NULL COMMENT '部门名称',
  `parent_id` varchar(255) NOT NULL COMMENT '部门父级ID',
  `company_type` varchar(20) NOT NULL DEFAULT 'platform' COMMENT '组织类型 platform/customer/carrier',
  `company_id` bigint DEFAULT NULL COMMENT '所属公司ID',
  `ancestors` varchar(500) DEFAULT '0' COMMENT '祖级列表',
  `order_num` int NOT NULL DEFAULT '0' COMMENT '显示顺序',
  `leader` varchar(255) DEFAULT NULL COMMENT '负责人',
  `phone` varchar(255) DEFAULT NULL COMMENT '联系电话',
  `email` varchar(255) DEFAULT NULL COMMENT '邮箱',
  `status` int NOT NULL DEFAULT '0' COMMENT '状态(0:启用,1:禁用)',
  `is_del` int NOT NULL DEFAULT '0' COMMENT '是否删除(0:否,1:是)',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`dept_id`),
  KEY `idx_sys_dept_company` (`company_type`,`company_id`)
) ENGINE=InnoDB AUTO_INCREMENT=355 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统部门表：组织机构部门树';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_dict`
--

DROP TABLE IF EXISTS `sys_dict`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_dict` (
  `dict_id` int NOT NULL AUTO_INCREMENT COMMENT '主键id',
  `dict_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '字典名称',
  `dict_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '字典编码',
  `status` varchar(100) NOT NULL DEFAULT '0' COMMENT '状态 (0：启用 ，1：禁用)',
  `remark` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL COMMENT '备注',
  `is_del` varchar(100) NOT NULL DEFAULT '0' COMMENT '删除标识（0：未删除，1：已删除）',
  `create_by` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '创建人',
  `create_time` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '更新人',
  `update_time` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`dict_id`),
  KEY `idx_dict_code` (`dict_code`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='字典管理';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_dict_data`
--

DROP TABLE IF EXISTS `sys_dict_data`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_dict_data` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键id',
  `dict_label` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '字段名称',
  `dict_value` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '字段值',
  `status` varchar(100) NOT NULL DEFAULT '0' COMMENT '状态(0：启用，1：禁用)',
  `remark` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL COMMENT '备注',
  `dict_id` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '主表id',
  `is_del` varchar(100) NOT NULL DEFAULT '0' COMMENT '删除标识（0：未删除，1：已删除）',
  `create_by` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '创建人',
  `create_time` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '更新人',
  `update_time` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_dict_data_dict` (`dict_id`,`is_del`)
) ENGINE=InnoDB AUTO_INCREMENT=81 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='字典数据表：字典项明细';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_file`
--

DROP TABLE IF EXISTS `sys_file`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_file` (
  `file_id` bigint NOT NULL AUTO_INCREMENT COMMENT '文件ID',
  `original_filename` varchar(255) DEFAULT NULL COMMENT '原始文件名',
  `file_name` varchar(500) DEFAULT NULL COMMENT '存储路径',
  `new_file_name` varchar(255) DEFAULT NULL COMMENT '磁盘文件名',
  `url` varchar(500) DEFAULT NULL COMMENT '访问URL',
  `file_size` bigint DEFAULT NULL COMMENT '文件大小（字节）',
  `file_type` varchar(64) DEFAULT NULL COMMENT '扩展名/类型',
  `content_type` varchar(128) DEFAULT NULL COMMENT 'MIME类型',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0正常 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  PRIMARY KEY (`file_id`),
  KEY `idx_sys_file_remark` (`remark`),
  KEY `idx_sys_file_is_del` (`is_del`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='上传文件元数据';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_login_log`
--

DROP TABLE IF EXISTS `sys_login_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_login_log` (
  `info_id` bigint NOT NULL AUTO_INCREMENT COMMENT '访问编号',
  `user_name` varchar(64) NOT NULL DEFAULT '' COMMENT '用户名称',
  `ipaddr` varchar(128) NOT NULL DEFAULT '' COMMENT '登录地址',
  `login_location` varchar(255) NOT NULL DEFAULT '' COMMENT '登录地点',
  `browser` varchar(128) NOT NULL DEFAULT '' COMMENT '浏览器',
  `os` varchar(128) NOT NULL DEFAULT '' COMMENT '操作系统',
  `status` int NOT NULL DEFAULT '0' COMMENT '登录状态(0成功 1失败)',
  `msg` varchar(500) NOT NULL DEFAULT '' COMMENT '描述',
  `login_time` datetime NOT NULL COMMENT '访问时间',
  `user_agent` varchar(500) DEFAULT NULL COMMENT 'User-Agent',
  `client_type` varchar(16) NOT NULL DEFAULT 'web' COMMENT '客户端类型(web管理端 app移动端)',
  PRIMARY KEY (`info_id`),
  KEY `idx_login_time` (`login_time`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统登录日志表：登录成功/失败及终端信息';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_menu`
--

DROP TABLE IF EXISTS `sys_menu`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_menu` (
  `menu_id` int NOT NULL AUTO_INCREMENT COMMENT '菜单id',
  `menu_name` varchar(255) NOT NULL COMMENT '菜单名称',
  `menu_path` varchar(255) DEFAULT NULL COMMENT '路由地址',
  `perms` varchar(255) DEFAULT NULL COMMENT '权限标识',
  `btn_key` varchar(100) DEFAULT NULL COMMENT '按钮标识（按钮类型必填，如 add/edit/export，参与 perms 拼接）',
  `icon` varchar(255) DEFAULT NULL COMMENT '菜单图标',
  `parent_id` int NOT NULL DEFAULT '0' COMMENT '父菜单ID',
  `menu_type` int NOT NULL DEFAULT '0' COMMENT '菜单类型(0:目录,1:菜单,2:按钮,3:页面)',
  `hidden` int NOT NULL DEFAULT '0' COMMENT '是否隐藏(0:否,1:是)',
  `keep_alive` int NOT NULL DEFAULT '1' COMMENT '是否缓存(0:不缓存,1:缓存)',
  `has_perm` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '是否开启页面权限',
  `order_num` int NOT NULL DEFAULT '0' COMMENT '排序',
  `status` int NOT NULL DEFAULT '0' COMMENT '状态(0:启用,1:禁用)',
  `is_del` int NOT NULL DEFAULT '0' COMMENT '是否删除(0:否,1:是)',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`menu_id`)
) ENGINE=InnoDB AUTO_INCREMENT=124 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统菜单表：后台菜单、路由与按钮权限';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_message`
--

DROP TABLE IF EXISTS `sys_message`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_message` (
  `message_id` bigint NOT NULL AUTO_INCREMENT COMMENT '消息ID',
  `user_id` bigint NOT NULL COMMENT '接收用户ID',
  `title` varchar(128) NOT NULL COMMENT '标题',
  `content` varchar(2000) NOT NULL COMMENT '内容',
  `msg_type` varchar(32) NOT NULL DEFAULT 'system' COMMENT '类型 system/order/waybill',
  `read_flag` char(1) NOT NULL DEFAULT '0' COMMENT '已读 0未读 1已读',
  `read_time` datetime DEFAULT NULL COMMENT '阅读时间',
  `biz_type` varchar(64) DEFAULT NULL COMMENT '业务类型',
  `biz_id` varchar(64) DEFAULT NULL COMMENT '业务ID',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  PRIMARY KEY (`message_id`),
  KEY `idx_sys_message_user` (`user_id`,`read_flag`,`is_del`),
  KEY `idx_sys_message_create` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='站内消息收件箱';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_monitor_log`
--

DROP TABLE IF EXISTS `sys_monitor_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_monitor_log` (
  `log_id` bigint NOT NULL AUTO_INCREMENT COMMENT '日志主键',
  `log_type` varchar(16) NOT NULL DEFAULT 'ERROR' COMMENT 'ERROR|PERF|API',
  `kind` varchar(16) NOT NULL DEFAULT 'PAGE' COMMENT 'PAGE|API|RESOURCE|VITAL',
  `level` varchar(16) NOT NULL DEFAULT 'error' COMMENT 'error|warning',
  `summary` varchar(512) NOT NULL DEFAULT '' COMMENT '摘要',
  `message` text COMMENT '详细信息',
  `stack` text COMMENT '堆栈',
  `error_type` varchar(128) DEFAULT NULL COMMENT '错误类型',
  `source_file` varchar(512) DEFAULT NULL COMMENT '来源文件/资源',
  `component_name` varchar(128) DEFAULT NULL COMMENT '组件名',
  `route_path` varchar(512) DEFAULT NULL COMMENT '路由路径',
  `page_url` varchar(1024) DEFAULT NULL COMMENT '页面 URL',
  `fingerprint` varchar(128) DEFAULT NULL COMMENT '指纹',
  `session_id` varchar(64) DEFAULT NULL COMMENT '会话 ID',
  `user_label` varchar(64) DEFAULT NULL COMMENT '用户标识',
  `http_method` varchar(10) DEFAULT NULL COMMENT 'HTTP 方法',
  `http_url` varchar(512) DEFAULT NULL COMMENT '请求 URL',
  `http_status` int DEFAULT NULL COMMENT 'HTTP 状态码',
  `metric_name` varchar(32) DEFAULT NULL COMMENT '性能指标名',
  `metric_value` double DEFAULT NULL COMMENT '性能指标值',
  `metric_rating` varchar(32) DEFAULT NULL COMMENT '指标评级',
  `duration_ms` int DEFAULT NULL COMMENT '耗时(ms)',
  `env` varchar(32) DEFAULT NULL COMMENT '环境',
  `release` varchar(64) DEFAULT NULL COMMENT '版本',
  `user_agent` varchar(500) DEFAULT NULL COMMENT 'User-Agent',
  `reporter` varchar(64) DEFAULT NULL COMMENT '上报 SDK',
  `breadcrumbs` text COMMENT '面包屑 JSON',
  `extra` text COMMENT '扩展 JSON',
  `occurred_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发生时间',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '入库时间',
  PRIMARY KEY (`log_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统监控日志表：前端错误、性能与 API 上报';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_oper_log`
--

DROP TABLE IF EXISTS `sys_oper_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_oper_log` (
  `oper_id` bigint NOT NULL AUTO_INCREMENT COMMENT '日志主键',
  `title` varchar(64) NOT NULL DEFAULT '' COMMENT '模块标题',
  `business_type` int NOT NULL DEFAULT '0' COMMENT '业务类型(0其它 1新增 2修改 3删除 4查询)',
  `method` varchar(200) NOT NULL DEFAULT '' COMMENT '方法名称',
  `request_method` varchar(10) DEFAULT '' COMMENT '请求方式',
  `operator_type` int DEFAULT '0' COMMENT '操作类别（0其它 1后台用户 2手机端用户）',
  `oper_name` varchar(64) NOT NULL DEFAULT '' COMMENT '操作人员账号',
  `dept_name` varchar(50) DEFAULT '' COMMENT '部门名称',
  `oper_url` varchar(512) NOT NULL DEFAULT '' COMMENT '请求URL',
  `oper_ip` varchar(128) NOT NULL DEFAULT '' COMMENT '主机地址',
  `oper_location` varchar(255) DEFAULT '' COMMENT '操作地点',
  `oper_param` text COMMENT '请求参数',
  `json_result` text COMMENT '返回结果',
  `change_diff` text COMMENT '字段变更JSON',
  `status` int NOT NULL DEFAULT '0' COMMENT '操作状态(0成功 1失败)',
  `error_msg` varchar(2000) DEFAULT NULL COMMENT '错误消息',
  `oper_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
  `cost_time` int NOT NULL DEFAULT '0' COMMENT '消耗时间(ms)',
  `user_agent` varchar(500) DEFAULT NULL COMMENT 'User-Agent',
  PRIMARY KEY (`oper_id`),
  KEY `idx_oper_time` (`oper_time`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统操作日志表：后台接口操作审计';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_post`
--

DROP TABLE IF EXISTS `sys_post`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_post` (
  `post_id` int NOT NULL AUTO_INCREMENT COMMENT '岗位ID',
  `post_code` varchar(255) NOT NULL COMMENT '岗位编码',
  `post_name` varchar(255) NOT NULL COMMENT '岗位名称',
  `dept_id` int NOT NULL DEFAULT '0' COMMENT '所属部门ID',
  `company_type` varchar(20) NOT NULL DEFAULT 'platform' COMMENT '组织类型 platform/customer/carrier',
  `company_id` bigint DEFAULT NULL COMMENT '所属公司ID',
  `post_sort` int NOT NULL DEFAULT '0' COMMENT '显示顺序',
  `status` int NOT NULL DEFAULT '0' COMMENT '状态(0:正常,1:停用)',
  `remark` varchar(255) DEFAULT NULL COMMENT '备注',
  `is_del` int NOT NULL DEFAULT '0' COMMENT '是否删除(0:否,1:是)',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`post_id`),
  KEY `idx_sys_post_company` (`company_type`,`company_id`)
) ENGINE=InnoDB AUTO_INCREMENT=355 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统岗位表：岗位职务字典';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_role`
--

DROP TABLE IF EXISTS `sys_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_role` (
  `role_id` int NOT NULL AUTO_INCREMENT COMMENT '角色id',
  `role_code` varchar(255) NOT NULL COMMENT '角色编码',
  `role_key` varchar(100) NOT NULL DEFAULT '' COMMENT '权限字符',
  `role_name` varchar(255) NOT NULL COMMENT '角色名称',
  `company_type` varchar(20) NOT NULL DEFAULT 'platform' COMMENT '组织类型 platform/customer/carrier',
  `company_id` bigint DEFAULT NULL COMMENT '所属公司ID，平台内部为空',
  `status` int NOT NULL DEFAULT '0' COMMENT '状态(0:启用,1:禁用)',
  `order_num` int NOT NULL DEFAULT '0' COMMENT '显示顺序',
  `remark` varchar(255) DEFAULT NULL COMMENT '备注',
  `is_del` int NOT NULL DEFAULT '0' COMMENT '是否删除(0:否,1:是)',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`role_id`),
  KEY `idx_sys_role_company` (`company_type`,`company_id`)
) ENGINE=InnoDB AUTO_INCREMENT=355 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统角色表：RBAC 权限角色定义';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_role_menu`
--

DROP TABLE IF EXISTS `sys_role_menu`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_role_menu` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键id',
  `role_id` varchar(255) NOT NULL COMMENT '角色id',
  `menu_id` int NOT NULL COMMENT '菜单id',
  `is_parent` int NOT NULL DEFAULT '0' COMMENT '是否为父节点',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统角色菜单关联表：角色与菜单权限多对多绑定';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_user`
--

DROP TABLE IF EXISTS `sys_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_user` (
  `user_id` int NOT NULL AUTO_INCREMENT COMMENT '用户id',
  `account` varchar(255) NOT NULL COMMENT '用户账号',
  `password_hash` varchar(255) NOT NULL COMMENT '用户密码哈希',
  `user_name` varchar(255) NOT NULL COMMENT '用户名称',
  `sex` varchar(255) NOT NULL DEFAULT '男' COMMENT '性别',
  `age` int NOT NULL DEFAULT '18' COMMENT '年龄',
  `account_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '账号类型 staff（后台） driver（司机）',
  `user_code` varchar(100) NOT NULL DEFAULT '' COMMENT '用户编码',
  `id_card` varchar(32) NOT NULL DEFAULT '' COMMENT '身份证号',
  `id_card_cipher` varchar(512) NOT NULL DEFAULT '' COMMENT '身份证密文',
  `id_card_secret_key` varchar(128) NOT NULL DEFAULT '' COMMENT '身份证解密密钥',
  `education` varchar(64) NOT NULL DEFAULT '' COMMENT '学历',
  `dept_id` varchar(255) NOT NULL DEFAULT '' COMMENT '部门id',
  `post_id` varchar(255) NOT NULL DEFAULT '' COMMENT '岗位id',
  `company_id` bigint DEFAULT NULL COMMENT '所属公司ID',
  `company_type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL COMMENT '组织类型 platform/customer/carrier',
  `phone` varchar(255) NOT NULL COMMENT '手机号码',
  `phone_cipher` varchar(512) NOT NULL DEFAULT '' COMMENT '手机号密文',
  `phone_secret_key` varchar(128) NOT NULL DEFAULT '' COMMENT '手机号解密密钥',
  `email` varchar(255) NOT NULL DEFAULT '' COMMENT '邮箱',
  `address` varchar(255) NOT NULL DEFAULT '' COMMENT '地址',
  `status` int NOT NULL DEFAULT '0' COMMENT '状态(0:启用,1:禁用)',
  `is_del` int NOT NULL DEFAULT '0' COMMENT '是否删除(0:否,1:是)',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`user_id`),
  KEY `idx_sys_user_company` (`company_type`,`company_id`)
) ENGINE=InnoDB AUTO_INCREMENT=707 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统用户表：后台管理端登录账号及人员档案';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sys_user_role`
--

DROP TABLE IF EXISTS `sys_user_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sys_user_role` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键id',
  `user_id` varchar(255) NOT NULL COMMENT '用户id',
  `role_id` int NOT NULL COMMENT '角色id',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统用户角色关联表：用户与角色多对多绑定';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_carrier`
--

DROP TABLE IF EXISTS `tms_carrier`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_carrier` (
  `carrier_id` bigint NOT NULL AUTO_INCREMENT COMMENT '承运商ID',
  `carrier_no` varchar(32) NOT NULL COMMENT '承运商编号',
  `carrier_name` varchar(100) NOT NULL COMMENT '承运商名称',
  `short_name` varchar(50) DEFAULT NULL COMMENT '承运商简称',
  `legal_person` varchar(50) NOT NULL COMMENT '法人姓名',
  `carrier_type` varchar(50) NOT NULL COMMENT '承运商类型',
  `carrier_level` varchar(10) DEFAULT NULL COMMENT '承运商评级 A/B/C',
  `tax_reg_no` varchar(50) DEFAULT NULL COMMENT '税务登记号',
  `region` varchar(100) DEFAULT NULL COMMENT '所在区域编码，逗号分隔',
  `company_address` varchar(255) DEFAULT NULL COMMENT '公司地址',
  `company_email` varchar(100) DEFAULT NULL COMMENT '公司邮箱',
  `status` char(1) NOT NULL DEFAULT '0' COMMENT '合作状态（0启用 1停用）',
  `business_license_no` varchar(64) DEFAULT NULL COMMENT '营业执照号',
  `business_license_url` varchar(500) DEFAULT NULL COMMENT '营业执照附件',
  `road_permit_no` varchar(64) DEFAULT NULL COMMENT '道路运输经营许可证号',
  `road_permit_url` varchar(500) DEFAULT NULL COMMENT '道路运输许可证附件',
  `contact_name` varchar(50) NOT NULL COMMENT '联系人姓名',
  `contact_phone` varchar(20) NOT NULL COMMENT '联系人手机',
  `contact_dept` varchar(50) DEFAULT NULL COMMENT '所在部门',
  `contact_title` varchar(50) DEFAULT NULL COMMENT '职位',
  `contact_email` varchar(100) DEFAULT NULL COMMENT '邮箱',
  `contact_wechat` varchar(50) DEFAULT NULL COMMENT '微信',
  `settle_type` varchar(20) NOT NULL COMMENT '结算方式（cash/monthly/period）',
  `invoice_title` varchar(100) NOT NULL COMMENT '发票抬头',
  `tax_no` varchar(50) DEFAULT NULL COMMENT '纳税人识别号',
  `bank_name` varchar(100) DEFAULT NULL COMMENT '开户行',
  `bank_account_name` varchar(100) DEFAULT NULL COMMENT '开户名称',
  `bank_account_no` varchar(50) DEFAULT NULL COMMENT '银行账号',
  `contract_signed` char(1) NOT NULL DEFAULT '0' COMMENT '是否签订合同（0否 1是）',
  `contract_file_url` varchar(500) DEFAULT NULL COMMENT '合同附件',
  `contract_expire_date` date DEFAULT NULL COMMENT '合同到期日',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (`carrier_id`),
  UNIQUE KEY `uk_carrier_no` (`carrier_no`),
  KEY `idx_carrier_name` (`carrier_name`),
  KEY `idx_carrier_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='承运商表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_csgn_contract`
--

DROP TABLE IF EXISTS `tms_csgn_contract`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_csgn_contract` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `contract_no` varchar(50) DEFAULT NULL COMMENT '合同编号',
  `order_id` bigint DEFAULT NULL COMMENT '关联订单ID',
  `order_no` varchar(50) DEFAULT NULL COMMENT '关联订单号',
  `contract_name` varchar(100) NOT NULL COMMENT '合同名称',
  `contract_status` varchar(32) DEFAULT '0' COMMENT '合同状态（0待双方签署 1待甲方签署 2待乙方签署 3已签署 4变更中 5已作废）',
  `party_a` varchar(100) NOT NULL COMMENT '甲方',
  `party_b` varchar(100) NOT NULL COMMENT '乙方',
  `contract_amount` decimal(18,2) NOT NULL DEFAULT '0.00' COMMENT '合同金额',
  `contract_start_time` date NOT NULL COMMENT '合同开始时间',
  `contract_end_time` date NOT NULL COMMENT '合同结束时间',
  `customer_quote` decimal(18,2) DEFAULT NULL COMMENT '客户报价(元)',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  `pdf_url` varchar(500) DEFAULT NULL COMMENT '合同PDF访问路径',
  `pdf_file_id` bigint DEFAULT NULL COMMENT '合同PDF文件ID',
  `evidence_no` varchar(64) DEFAULT NULL COMMENT '电子签署存证编号',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_contract_no` (`contract_no`),
  KEY `idx_order_no` (`order_no`),
  KEY `idx_contract_status` (`contract_status`),
  KEY `idx_create_time` (`create_time`),
  KEY `idx_order_id` (`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='托运合同';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_csgn_contract_sign`
--

DROP TABLE IF EXISTS `tms_csgn_contract_sign`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_csgn_contract_sign` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `contract_id` bigint NOT NULL COMMENT '托运合同ID',
  `party` char(1) NOT NULL COMMENT '签署方（A甲方 B乙方）',
  `sign_url` varchar(500) DEFAULT NULL COMMENT '手写签名图',
  `seal_url` varchar(500) DEFAULT NULL COMMENT '电子章图（乙方常用）',
  `sign_time` datetime DEFAULT NULL COMMENT '签署时间',
  `sign_by` varchar(64) DEFAULT NULL COMMENT '签署人',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_contract_party` (`contract_id`,`party`),
  KEY `idx_contract_id` (`contract_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='托运合同签署记录';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_customer`
--

DROP TABLE IF EXISTS `tms_customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_customer` (
  `customer_id` bigint NOT NULL AUTO_INCREMENT COMMENT '客户ID',
  `customer_no` varchar(32) NOT NULL COMMENT '客户编号',
  `customer_name` varchar(100) NOT NULL COMMENT '客户名称',
  `short_name` varchar(50) DEFAULT NULL COMMENT '客户简称',
  `industry` varchar(50) DEFAULT NULL COMMENT '所属行业',
  `customer_level` varchar(20) NOT NULL COMMENT '客户级别',
  `customer_tags` varchar(200) DEFAULT NULL COMMENT '客户标签，逗号分隔',
  `region` varchar(100) DEFAULT NULL COMMENT '所在区域编码，逗号分隔',
  `company_address` varchar(255) DEFAULT NULL COMMENT '公司地址',
  `status` char(1) NOT NULL DEFAULT '0' COMMENT '合作状态（0启用 1停用）',
  `customer_source` varchar(50) DEFAULT NULL COMMENT '客户来源',
  `sales_user_name` varchar(50) DEFAULT NULL COMMENT '业务员',
  `business_license_no` varchar(64) DEFAULT NULL COMMENT '营业执照号',
  `business_license_url` varchar(500) DEFAULT NULL COMMENT '营业执照附件',
  `contact_name` varchar(50) NOT NULL COMMENT '联系人姓名',
  `contact_phone` varchar(20) NOT NULL COMMENT '联系人手机',
  `contact_dept` varchar(50) DEFAULT NULL COMMENT '所在部门',
  `contact_title` varchar(50) DEFAULT NULL COMMENT '职位',
  `contact_email` varchar(100) DEFAULT NULL COMMENT '邮箱',
  `contact_wechat` varchar(50) DEFAULT NULL COMMENT '微信',
  `settle_type` varchar(20) NOT NULL COMMENT '结算方式（cash/monthly/period）',
  `credit_limit` decimal(14,2) DEFAULT NULL COMMENT '信用额度',
  `pay_period_days` int DEFAULT NULL COMMENT '账期天数',
  `invoice_title` varchar(100) NOT NULL COMMENT '发票抬头',
  `tax_no` varchar(50) DEFAULT NULL COMMENT '纳税人识别号',
  `bank_name` varchar(100) DEFAULT NULL COMMENT '开户行',
  `bank_account_name` varchar(100) DEFAULT NULL COMMENT '开户名称',
  `bank_account_no` varchar(50) DEFAULT NULL COMMENT '银行账号',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `uk_customer_no` (`customer_no`),
  KEY `idx_customer_name` (`customer_name`),
  KEY `idx_customer_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='客户表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_driver`
--

DROP TABLE IF EXISTS `tms_driver`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_driver` (
  `driver_id` bigint NOT NULL AUTO_INCREMENT COMMENT '司机ID',
  `user_id` bigint DEFAULT NULL COMMENT '绑定系统用户ID(sys_user.user_id)',
  `driver_type` varchar(16) NOT NULL DEFAULT 'company' COMMENT '司机类型(social社会/company公司自有)',
  `driver_no` varchar(32) NOT NULL COMMENT '司机编号',
  `driver_name` varchar(64) NOT NULL COMMENT '司机姓名',
  `id_card_no` varchar(32) DEFAULT NULL COMMENT '身份证号',
  `gender` char(1) DEFAULT '0' COMMENT '性别（0男 1女）',
  `age` int DEFAULT NULL COMMENT '年龄',
  `phone` varchar(20) NOT NULL COMMENT '手机号码',
  `license_type` varchar(16) DEFAULT NULL COMMENT '驾照类型',
  `driving_years` int DEFAULT NULL COMMENT '驾龄（年）',
  `emergency_contact` varchar(64) DEFAULT NULL COMMENT '紧急联系人',
  `emergency_phone` varchar(20) DEFAULT NULL COMMENT '联系人电话',
  `carrier_id` bigint DEFAULT NULL COMMENT '所属承运商ID',
  `company_id` bigint DEFAULT NULL COMMENT '所属公司ID',
  `company_name` varchar(100) DEFAULT NULL COMMENT '所属公司名称',
  `address` varchar(255) DEFAULT NULL COMMENT '家庭地址',
  `id_card_front_url` varchar(500) DEFAULT NULL COMMENT '身份证正面',
  `id_card_back_url` varchar(500) DEFAULT NULL COMMENT '身份证反面',
  `license_front_url` varchar(500) DEFAULT NULL COMMENT '驾驶证主页',
  `license_back_url` varchar(500) DEFAULT NULL COMMENT '驾驶证副页',
  `cert_status` varchar(16) NOT NULL DEFAULT 'none' COMMENT '资质认证 none/pending/approved/rejected',
  `cert_reject_reason` varchar(500) DEFAULT NULL COMMENT '认证驳回原因',
  `cert_submit_time` datetime DEFAULT NULL COMMENT '认证提交时间',
  `cert_audit_time` datetime DEFAULT NULL COMMENT '认证审核时间',
  `cert_audit_by` varchar(64) DEFAULT NULL COMMENT '认证审核人',
  `status` char(1) NOT NULL DEFAULT '0' COMMENT '状态（0启用 1停用）',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (`driver_id`),
  UNIQUE KEY `uk_driver_no` (`driver_no`),
  UNIQUE KEY `uk_driver_user` (`user_id`),
  KEY `idx_driver_carrier` (`carrier_id`),
  KEY `idx_driver_phone` (`phone`),
  KEY `idx_driver_status` (`status`),
  KEY `idx_driver_type` (`driver_type`),
  KEY `idx_driver_cert_status` (`cert_status`)
) ENGINE=InnoDB AUTO_INCREMENT=353 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='司机信息表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_order`
--

DROP TABLE IF EXISTS `tms_order`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_order` (
  `order_id` bigint NOT NULL AUTO_INCREMENT COMMENT '订单ID',
  `order_no` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '订单编号',
  `waybill_no` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL COMMENT '关联运单号',
  `customer_id` bigint DEFAULT NULL COMMENT '客户ID',
  `carrier_id` bigint DEFAULT NULL COMMENT '承运商ID',
  `order_status` varchar(20) DEFAULT 'pending_accept' COMMENT '订单状态（pending_accept待接单 accepted已接单 open_for_grab待抢单 pending_depart待发车 in_transit运输中 signed已签收 completed已完成 rejected已拒绝 canceled已取消 exception异常）',
  `order_source` varchar(50) NOT NULL COMMENT '订单来源',
  `transport_type` varchar(50) NOT NULL COMMENT '运输类型/订单类型（如整车）',
  `sender_name` varchar(50) NOT NULL COMMENT '发货人',
  `sender_phone` varchar(20) NOT NULL COMMENT '发货联系电话',
  `origin_province` varchar(20) DEFAULT NULL COMMENT '始发地-省编码',
  `origin_city` varchar(20) DEFAULT NULL COMMENT '始发地-市编码',
  `origin_district` varchar(20) DEFAULT NULL COMMENT '始发地-区县编码',
  `origin_province_text` varchar(64) DEFAULT NULL COMMENT '始发地-省名称',
  `origin_city_text` varchar(64) DEFAULT NULL COMMENT '始发地-市名称',
  `origin_district_text` varchar(64) DEFAULT NULL COMMENT '始发地-区县名称',
  `sender_address` varchar(255) NOT NULL COMMENT '发货地址',
  `receiver_name` varchar(50) NOT NULL COMMENT '收货人',
  `receiver_phone` varchar(20) NOT NULL COMMENT '收货联系电话',
  `destination_province` varchar(20) DEFAULT NULL COMMENT '目的地-省编码',
  `destination_city` varchar(20) DEFAULT NULL COMMENT '目的地-市编码',
  `destination_district` varchar(20) DEFAULT NULL COMMENT '目的地-区县编码',
  `destination_province_text` varchar(64) DEFAULT NULL COMMENT '目的地-省名称',
  `destination_city_text` varchar(64) DEFAULT NULL COMMENT '目的地-市名称',
  `destination_district_text` varchar(64) DEFAULT NULL COMMENT '目的地-区县名称',
  `receiver_address` varchar(255) NOT NULL COMMENT '收货地址',
  `expect_arrive_time` datetime NOT NULL COMMENT '期望送达时间',
  `take_order_time` datetime DEFAULT NULL COMMENT '接单时间',
  `customer_quote` decimal(12,2) NOT NULL COMMENT '客户报价',
  `estimated_mileage` decimal(12,1) DEFAULT NULL COMMENT '预计运输里程(公里)',
  `scheduling_method` char(1) DEFAULT NULL COMMENT '调度方式(0指派 1社会抢单)',
  `load_time` datetime DEFAULT NULL COMMENT '要求装货时间',
  `grab_quote` decimal(12,2) DEFAULT NULL COMMENT '司机报价(元/趟)',
  `grab_settle_type` varchar(20) DEFAULT NULL COMMENT '结算方式(arrival/receipt/other)',
  `driver_remark` varchar(500) DEFAULT NULL COMMENT '给司机备注',
  `grab_publish_time` datetime DEFAULT NULL COMMENT '发布抢单时间',
  `is_del` char(1) NOT NULL COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  `remark` varchar(500) DEFAULT NULL COMMENT '订单备注',
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `uk_order_no` (`order_no`),
  KEY `idx_order_status` (`order_status`),
  KEY `idx_create_time` (`create_time`),
  KEY `idx_origin_region` (`origin_province`,`origin_city`,`origin_district`),
  KEY `idx_destination_region` (`destination_province`,`destination_city`,`destination_district`),
  KEY `idx_carrier_id` (`carrier_id`)
) ENGINE=InnoDB AUTO_INCREMENT=104 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='订单主表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_order_cargo`
--

DROP TABLE IF EXISTS `tms_order_cargo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_order_cargo` (
  `cargo_id` bigint NOT NULL AUTO_INCREMENT COMMENT '货物ID',
  `order_id` bigint NOT NULL COMMENT '订单ID',
  `waybill_id` bigint DEFAULT NULL COMMENT '运单ID，同一张运单上的货物共用一车一司机',
  `sort_num` int DEFAULT '1' COMMENT '序号',
  `cargo_name` varchar(100) NOT NULL COMMENT '货物名称',
  `cargo_type` varchar(50) DEFAULT NULL COMMENT '货物类型',
  `quantity` decimal(12,2) NOT NULL COMMENT '数量',
  `unit` varchar(20) NOT NULL COMMENT '单位',
  `weight` decimal(12,3) NOT NULL COMMENT '重量kg',
  `req_vehicle_type` varchar(50) DEFAULT NULL COMMENT '需求车型',
  `req_vehicle_length` varchar(50) DEFAULT NULL COMMENT '需求车长',
  `receive_status` varchar(20) NOT NULL DEFAULT 'pending' COMMENT '到货确认状态 pending未到货 delivered已送达待确认 confirmed客户已确认',
  `delivered_time` datetime DEFAULT NULL COMMENT '司机送达时间',
  `confirmed_time` datetime DEFAULT NULL COMMENT '客户确认收货时间',
  `is_del` char(1) NOT NULL COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`cargo_id`),
  KEY `idx_order_id` (`order_id`),
  KEY `idx_order_cargo_waybill` (`waybill_id`)
) ENGINE=InnoDB AUTO_INCREMENT=422 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='订单货物信息子表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_tabulation`
--

DROP TABLE IF EXISTS `tms_tabulation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_tabulation` (
  `waybill_id` bigint NOT NULL AUTO_INCREMENT COMMENT '运单ID',
  `waybill_no` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '运单编号',
  `order_id` bigint NOT NULL COMMENT '订单ID',
  `driver_id` bigint DEFAULT NULL COMMENT '执行司机档案ID(tms_driver.driver_id)',
  `vehicle_id` bigint DEFAULT NULL COMMENT '执行车辆ID(tms_vehicle.vehicle_id)',
  `waybill_status` varchar(20) DEFAULT 'pending_dispatch' COMMENT '运单状态（pending_dispatch待派车 in_transit运输中 signed已签收 canceled已取消 exception异常）',
  `transport_limit_hours` decimal(10,1) DEFAULT NULL COMMENT '要求运输时长（小时），调度时可从订单带入',
  `actual_ship_time` datetime DEFAULT NULL COMMENT '实际发货时间',
  `actual_receive_time` datetime DEFAULT NULL COMMENT '实际收货时间',
  `is_del` char(1) NOT NULL COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '创建人',
  `update_by` varchar(255) NOT NULL DEFAULT 'admin' COMMENT '更新人',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  PRIMARY KEY (`waybill_id`),
  UNIQUE KEY `uk_waybill_no` (`waybill_no`),
  KEY `idx_order_id` (`order_id`),
  KEY `idx_waybill_status` (`waybill_status`),
  KEY `idx_actual_ship_time` (`actual_ship_time`),
  KEY `idx_actual_receive_time` (`actual_receive_time`),
  KEY `idx_tabulation_driver` (`driver_id`),
  KEY `idx_tabulation_vehicle` (`vehicle_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='运单表(tms_tabulation)';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tms_vehicle`
--

DROP TABLE IF EXISTS `tms_vehicle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tms_vehicle` (
  `vehicle_id` bigint NOT NULL AUTO_INCREMENT COMMENT '车辆ID',
  `vehicle_no` varchar(32) NOT NULL COMMENT '车辆编号',
  `plate_no` varchar(32) NOT NULL COMMENT '车牌号码',
  `vehicle_type` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '车辆类型',
  `vehicle_length` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '车辆长度',
  `rated_passengers` int DEFAULT NULL COMMENT '核定载客',
  `vehicle_color` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '车辆颜色',
  `vehicle_brand` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '车辆品牌',
  `rated_volume` decimal(12,2) DEFAULT NULL COMMENT '核载体积(m³)',
  `rated_weight` decimal(12,2) NOT NULL COMMENT '核载重量(kg)',
  `manufacture_date` date NOT NULL COMMENT '出厂日期',
  `service_years` int NOT NULL COMMENT '车辆年限',
  `manufacturer` varchar(128) DEFAULT NULL COMMENT '制造商',
  `driver_id` bigint NOT NULL COMMENT '绑定司机ID',
  `carrier_id` bigint DEFAULT NULL COMMENT '所属承运商ID（社会司机可空）',
  `company_id` bigint DEFAULT NULL COMMENT '所属公司ID（社会司机可空）',
  `company_name` varchar(100) DEFAULT NULL COMMENT '所属公司名称（社会司机可空）',
  `vehicle_photo_url` varchar(500) DEFAULT NULL COMMENT '车辆照片',
  `road_permit_url` varchar(500) DEFAULT NULL COMMENT '道路运输证/营运证主证',
  `road_permit_back_url` varchar(500) DEFAULT NULL COMMENT '道路运输证/营运证副证',
  `status` char(1) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT '0' COMMENT '状态（0-空闲，1-在途，2-维修，3-保养，4-事故，5-停运，6-报废）',
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  `is_del` char(1) NOT NULL DEFAULT '0' COMMENT '删除标志（0存在 1删除）',
  `create_by` varchar(64) DEFAULT '' COMMENT '创建者',
  `create_time` datetime DEFAULT NULL COMMENT '创建时间',
  `update_by` varchar(64) DEFAULT '' COMMENT '更新者',
  `update_time` datetime DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (`vehicle_id`),
  UNIQUE KEY `uk_vehicle_no` (`vehicle_no`),
  UNIQUE KEY `uk_plate_no` (`plate_no`),
  KEY `idx_vehicle_carrier` (`carrier_id`),
  KEY `idx_vehicle_driver` (`driver_id`),
  KEY `idx_vehicle_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=177 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='车辆信息表';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 17:12:45
