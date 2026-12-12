package com.tms.system.message.service;

import java.util.List;
import com.tms.system.message.domain.dto.SysMessageQuery;
import com.tms.system.message.domain.dto.SysMessageSaveReq;
import com.tms.system.message.domain.vo.SysMessageVo;

/**
 * 站内消息 服务层
 */
public interface ISysMessageService {
    /**
     * 查询消息列表
     *
     * @param query 查询条件
     * @return 消息列表
     */
    List<SysMessageVo> selectMessageList(SysMessageQuery query);

    /**
     * 按主键查询消息
     *
     * @param messageId 消息ID
     * @return 消息信息
     */
    SysMessageVo selectMessageById(Long messageId);

    /**
     * 发送站内消息给指定用户
     *
     * @param req 消息参数
     * @return 影响行数
     */
    int sendMessage(SysMessageSaveReq req);

    /**
     * 标记单条已读（仅本人消息）
     *
     * @param messageId 消息ID
     * @param userId 用户ID
     * @return 影响行数
     */
    int markRead(Long messageId, Long userId);

    /**
     * 标记当前用户全部已读
     *
     * @param userId 用户ID
     * @return 影响行数
     */
    int markAllRead(Long userId);

    /**
     * 统计未读数量
     *
     * @param userId 用户ID
     * @return 未读条数
     */
    int countUnread(Long userId);
}
