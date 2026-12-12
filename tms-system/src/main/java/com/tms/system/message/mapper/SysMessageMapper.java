package com.tms.system.message.mapper;

import java.util.Date;
import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.tms.system.message.domain.dto.SysMessageQuery;
import com.tms.system.message.domain.dto.SysMessageSaveReq;
import com.tms.system.message.domain.vo.SysMessageVo;

/**
 * 站内消息 数据层
 */
public interface SysMessageMapper {
    /**
     * 消息列表查询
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
    SysMessageVo selectMessageById(@Param("messageId") Long messageId);

    /**
     * 新增站内消息
     *
     * @param req 消息参数
     * @return 影响行数
     */
    int insertMessage(SysMessageSaveReq req);

    /**
     * 标记单条已读
     *
     * @param messageId 消息ID
     * @param userId 用户ID
     * @param readTime 阅读时间
     * @return 影响行数
     */
    int markRead(@Param("messageId") Long messageId, @Param("userId") Long userId, @Param("readTime") Date readTime);

    /**
     * 标记用户全部未读为已读
     *
     * @param userId 用户ID
     * @param readTime 阅读时间
     * @return 影响行数
     */
    int markAllRead(@Param("userId") Long userId, @Param("readTime") Date readTime);

    /**
     * 统计未读数量
     *
     * @param userId 用户ID
     * @return 未读条数
     */
    int countUnread(@Param("userId") Long userId);
}
