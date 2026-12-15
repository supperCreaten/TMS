package com.tms.framework.websocket;

import java.security.Principal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import com.tms.common.core.domain.model.AuthUser;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.system.system.domain.enums.OrgType;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.IOnlineStatsService;

/**
 * 首页在线统计：客户端主动请求刷新时推送。
 * 鉴权以 STOMP 会话 Principal 为准（不依赖 HTTP SecurityContext）。
 */
@Controller
public class OnlineStatsWsController
{
    @Autowired
    private IOnlineStatsService onlineStatsService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @MessageMapping(OnlineStatsWsTopics.APP_REFRESH)
    public void refresh(Principal principal)
    {
        assertPlatformAccess(principal);
        messagingTemplate.convertAndSend(OnlineStatsWsTopics.TOPIC_ONLINE, onlineStatsService.buildMonitorStats());
    }

    private void assertPlatformAccess(Principal principal)
    {
        LoginUser loginUser = resolveLoginUser(principal);
        AuthUser authUser = loginUser.getUser();
        String companyType = authUser instanceof SysUserVo user ? user.getCompanyType() : null;
        if (!SecurityUtils.isAdmin(loginUser.getUserId()) && !OrgType.isPlatform(companyType))
        {
            throw new ServiceException("无权查看在线统计", 403);
        }
    }

    private LoginUser resolveLoginUser(Principal principal)
    {
        if (principal instanceof Authentication authentication
                && authentication.getPrincipal() instanceof LoginUser loginUser)
        {
            return loginUser;
        }
        if (principal instanceof LoginUser loginUser)
        {
            return loginUser;
        }
        throw new ServiceException("获取用户信息异常", 401);
    }
}
