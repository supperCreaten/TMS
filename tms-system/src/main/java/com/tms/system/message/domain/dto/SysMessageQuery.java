package com.tms.system.message.domain.dto;

import lombok.Data;

/**
 * 站内消息查询条件
 */
@Data
public class SysMessageQuery {
    /** 接收用户ID */
    private Long userId;
    /** 已读标志（0未读 1已读） */
    private String readFlag;
    /** 消息类型 system/order/waybill */
    private String msgType;
    /** 关键字（标题/内容） */
    private String keyword;
}
