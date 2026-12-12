package com.tms.system.message.domain.vo;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

/**
 * 站内消息视图
 */
@Data
public class SysMessageVo {
    /** 消息ID */
    private Long messageId;
    /** 接收用户ID */
    private Long userId;
    /** 标题 */
    private String title;
    /** 内容 */
    private String content;
    /** 消息类型 system/order/waybill */
    private String msgType;
    /** 已读标志 0未读 1已读 */
    private String readFlag;
    /** 阅读时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date readTime;
    /** 业务类型 */
    private String bizType;
    /** 业务ID */
    private String bizId;
    /** 创建时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;
    /** 是否未读 */
    private Boolean unread;
}
