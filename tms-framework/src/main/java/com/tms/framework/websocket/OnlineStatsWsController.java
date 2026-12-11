package com.tms.framework.websocket;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import com.tms.common.core.domain.model.AuthUser;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.system.system.domain.enums.OrgType;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.IOnlineStatsService;

/**
 * 首页在线统计：客户端主动请求刷新时推送。
 */
@Controller
public class OnlineStatsWsController
{
    @Autowired
    private IOnlineStatsService onlineStatsService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @MessageMapping(OnlineStatsWsTopics.APP_REFRESH)
    public void refresh()
    {
        assertPlatformAccess();
        messagingTemplate.convertAndSend(OnlineStatsWsTopics.TOPIC_ONLINE, onlineStatsService.buildMonitorStats());
    }

    private void assertPlatformAccess()
    {
        AuthUser authUser = SecurityUtils.getLoginUser().getUser();
        String companyType = authUser instanceof SysUserVo user ? user.getCompanyType() : null;
        if (!SecurityUtils.isAdmin() && !OrgType.isPlatform(companyType))
        {
            throw new ServiceException("无权查看在线统计", 403);
        }
    }
}
