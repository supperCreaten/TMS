package com.tms.framework.web.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.enums.UserStatus;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.MessageUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.service.ISysUserService;
import com.tms.system.system.service.SysPermissionService;

/**
 * 用户验证处理
 *
 * @author tms
 */
@Service
public class UserDetailsServiceImpl implements UserDetailsService
{
    private static final Logger log = LoggerFactory.getLogger(UserDetailsServiceImpl.class);

    @Autowired
    private ISysUserService userService;
    
    @Autowired
    private SysPasswordService passwordService;

    @Autowired
    private SysPermissionService permissionService;

    /**
     * 按用户名加载登录用户并校验密码
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException
    {
        SysUserVo user = userService.selectUserByUserName(username);
        if (StringUtils.isNull(user))
        {
            log.info("登录用户：{} 不存在.", username);
            throw new ServiceException(MessageUtils.message("user.not.exists"));
        }
        else if (UserStatus.DELETED.getCode().equals(user.getDelFlag()))
        {
            log.info("登录用户：{} 已被删除.", username);
            throw new ServiceException(MessageUtils.message("user.password.delete"));
        }
        else if (UserStatus.DISABLE.getCode().equals(user.getStatus()))
        {
            log.info("登录用户：{} 已被停用.", username);
            throw new ServiceException(MessageUtils.message("user.blocked"));
        }

        passwordService.validate(user);

        return createLoginUser(user);
    }

    /**
     * 组装带菜单权限的 LoginUser。
     * 会话不缓存头像 Base64，避免 Redis 序列化拖慢登录/刷新及每次鉴权。
     */
    public UserDetails createLoginUser(SysUserVo user)
    {
        if (user != null)
        {
            user.setAvatar(null);
            user.setFullAvatar(null);
        }
        return new LoginUser(user.getUserId(), user, permissionService.getMenuPermission(user));
    }
}
