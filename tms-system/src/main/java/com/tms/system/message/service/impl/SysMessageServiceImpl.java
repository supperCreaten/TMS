package com.tms.system.message.service.impl;

import java.util.Date;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.StringUtils;
import com.tms.system.message.domain.dto.SysMessageQuery;
import com.tms.system.message.domain.dto.SysMessageSaveReq;
import com.tms.system.message.domain.vo.SysMessageVo;
import com.tms.system.message.mapper.SysMessageMapper;
import com.tms.system.message.service.ISysMessageService;

/**
 * 站内消息 服务实现
 */
@Service
public class SysMessageServiceImpl implements ISysMessageService {
    @Autowired
    private SysMessageMapper messageMapper;

    /**
     * 查询消息列表
     *
     * @param query 查询条件
     * @return 消息列表
     */
    @Override
    public List<SysMessageVo> selectMessageList(SysMessageQuery query) {
        List<SysMessageVo> list = messageMapper.selectMessageList(query);
        if (list != null) {
            for (SysMessageVo vo : list) {
                fillUnread(vo);
            }
        }
        return list;
    }

    /**
     * 按主键查询消息
     *
     * @param messageId 消息ID
     * @return 消息信息
     */
    @Override
    public SysMessageVo selectMessageById(Long messageId) {
        SysMessageVo vo = messageMapper.selectMessageById(messageId);
        fillUnread(vo);
        return vo;
    }

    /**
     * 发送站内消息给指定用户
     *
     * @param req 消息参数
     * @return 影响行数
     */
    @Override
    public int sendMessage(SysMessageSaveReq req) {
        if (req == null || req.getUserId() == null) {
            throw new ServiceException("消息接收人不能为空");
        }
        if (StringUtils.isEmpty(req.getTitle())) {
            throw new ServiceException("消息标题不能为空");
        }
        if (StringUtils.isEmpty(req.getContent())) {
            throw new ServiceException("消息内容不能为空");
        }
        if (StringUtils.isEmpty(req.getMsgType())) {
            req.setMsgType("system");
        }
        if (StringUtils.isEmpty(req.getCreateBy())) {
            req.setCreateBy("system");
        }
        return messageMapper.insertMessage(req);
    }

    /**
     * 标记单条已读（仅本人消息）
     *
     * @param messageId 消息ID
     * @param userId 用户ID
     * @return 影响行数
     */
    @Override
    public int markRead(Long messageId, Long userId) {
        return messageMapper.markRead(messageId, userId, new Date());
    }

    /**
     * 标记当前用户全部已读
     *
     * @param userId 用户ID
     * @return 影响行数
     */
    @Override
    public int markAllRead(Long userId) {
        return messageMapper.markAllRead(userId, new Date());
    }

    /**
     * 统计未读数量
     *
     * @param userId 用户ID
     * @return 未读条数
     */
    @Override
    public int countUnread(Long userId) {
        return messageMapper.countUnread(userId);
    }

    /**
     * 填充未读标记
     *
     * @param vo 消息视图
     */
    private void fillUnread(SysMessageVo vo) {
        if (vo == null) {
            return;
        }
        vo.setUnread("0".equals(vo.getReadFlag()));
    }
}
