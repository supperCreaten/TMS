package com.tms.framework.web.service;

import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import com.tms.common.constant.CacheConstants;
import com.tms.common.core.redis.RedisCache;
import com.tms.common.exception.user.UserPasswordNotMatchException;
import com.tms.common.exception.user.UserPasswordRetryLimitExceedException;
import com.tms.common.utils.SecurityUtils;
import com.tms.framework.security.context.AuthenticationContextHolder;
import com.tms.system.system.domain.vo.SysUserVo;

/**
 * 登录密码校验（含错误次数锁定）
 *
 * @author tms
 */
@Component
public class SysPasswordService
{
    @Autowired
    private RedisCache redisCache;

    @Value(value = "${user.password.maxRetryCount}")
    private int maxRetryCount;

    @Value(value = "${user.password.lockTime}")
    private int lockTime;

    private String getCacheKey(String username)
    {
        return CacheConstants.PWD_ERR_CNT_KEY + username;
    }

    /**
     * 从认证上下文取密码并校验（供 Spring Security UserDetailsService 使用）
     */
    public void validate(SysUserVo user)
    {
        Authentication authentication = AuthenticationContextHolder.getContext();
        String password = authentication.getCredentials().toString();
        validate(user, password);
    }

    /**
     * 校验明文密码；错误累计次数，超过上限锁定。
     */
    public void validate(SysUserVo user, String rawPassword)
    {
        String username = user.getAccount();
        Integer retryCount = redisCache.getCacheObject(getCacheKey(username));
        if (retryCount == null)
        {
            retryCount = 0;
        }
        if (retryCount >= maxRetryCount)
        {
            throw new UserPasswordRetryLimitExceedException(maxRetryCount, lockTime);
        }
        if (!matches(user, rawPassword))
        {
            retryCount = retryCount + 1;
            redisCache.setCacheObject(getCacheKey(username), retryCount, lockTime, TimeUnit.MINUTES);
            throw new UserPasswordNotMatchException();
        }
        clearLoginRecordCache(username);
    }

    public boolean matches(SysUserVo user, String rawPassword)
    {
        return SecurityUtils.matchesPassword(rawPassword, user.getPassword());
    }

    public void clearLoginRecordCache(String loginName)
    {
        if (redisCache.hasKey(getCacheKey(loginName)))
        {
            redisCache.deleteObject(getCacheKey(loginName));
        }
    }
}
