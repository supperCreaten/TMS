package com.tms.framework.websocket;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.StringUtils;
import com.tms.framework.web.service.TokenService;

/**
 * STOMP CONNECT 校验 JWT，写入会话 Principal；后续入站帧恢复 SecurityContext。
 */
@Component
public class WebSocketAuthChannelInterceptor implements ChannelInterceptor
{
    private static final String AUTH_HEADER = "Authorization";

    @Autowired
    private TokenService tokenService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel)
    {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null)
        {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand()))
        {
            String authorization = accessor.getFirstNativeHeader(AUTH_HEADER);
            if (StringUtils.isEmpty(authorization))
            {
                throw new ServiceException("未登录或令牌缺失", 401);
            }
            LoginUser loginUser = tokenService.getLoginUserByToken(authorization);
            if (loginUser == null)
            {
                throw new ServiceException("登录状态已过期", 401);
            }
            Authentication authentication =
                    new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities());
            accessor.setUser(authentication);
            SecurityContextHolder.getContext().setAuthentication(authentication);
            return message;
        }

        // SUBSCRIBE / SEND 等：从会话 Principal 恢复线程上下文，供 SecurityUtils 使用
        if (accessor.getUser() instanceof Authentication authentication)
        {
            SecurityContextHolder.getContext().setAuthentication(authentication);
        }
        return message;
    }

    @Override
    public void afterSendCompletion(Message<?> message, MessageChannel channel, boolean sent, Exception ex)
    {
        // 入站线程池复用时避免串号
        SecurityContextHolder.clearContext();
    }
}
