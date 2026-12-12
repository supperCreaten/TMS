package com.tms.system.message.domain.dto;

import lombok.Data;

/**
 * 站内消息发送参数
 */
@Data
public class SysMessageSaveReq {
    /** 消息ID（插入后回填） */
    private Long messageId;
    /** 接收用户ID */
    private Long userId;
    /** 标题 */
    private String title;
    /** 内容 */
    private String content;
    /** 消息类型 system/order/waybill */
    private String msgType;
    /** 业务类型 */
    private String bizType;
    /** 业务ID */
    private String bizId;
    /** 创建者 */
    private String createBy;
}
