package com.tms.framework.web.service;

import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.enums.UserStatus;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.MessageUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.domain.dto.SysUserQuery;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.ISysUserService;
import com.tms.system.system.service.SysPermissionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * 用户验证处理
 *
 * @author tms
 */
@Service
public class UserDetailsServiceImpl implements UserDetailsService {
    private static final Logger log = LoggerFactory.getLogger(UserDetailsServiceImpl.class);

    @Autowired
    private ISysUserService userService;

    @Autowired
    private SysPasswordService passwordService;

    @Autowired
    private SysPermissionService permissionService;

    /**
     * Spring Security 按账号加载用户（含状态与密码校验）
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        SysUserQuery query = new SysUserQuery();
        query.setAccount(username);
        SysUserVo user = userService.selectUserForAuth(query);
        if (StringUtils.isNull(user)) {
            log.info("登录用户：{} 不存在.", username);
            throw new ServiceException(MessageUtils.message("user.not.exists"));
        }
        validateUserStatus(user);
        passwordService.validate(user);
        return createLoginUser(user);
    }

    /**
     * 校验账号删除 / 停用状态
     */
    public void validateUserStatus(SysUserVo user) {
        if (UserStatus.DELETED.getCode().equals(user.getDelFlag())) {
            log.info("登录用户：{} 已被删除.", user.getAccount());
            throw new ServiceException(MessageUtils.message("user.password.delete"));
        }
        if (UserStatus.DISABLE.getCode().equals(user.getStatus())) {
            log.info("登录用户：{} 已被停用.", user.getAccount());
            throw new ServiceException(MessageUtils.message("user.blocked"));
        }
    }

    /**
     * 组装带菜单权限的 LoginUser。
     * 会话不缓存头像，避免 Redis 序列化拖慢登录/刷新及每次鉴权。
     */
    public LoginUser createLoginUser(SysUserVo user) {
        if (user != null) {
            user.setAvatar(null);
            user.setFullAvatar(null);
        }
        return new LoginUser(user.getUserId(), user, permissionService.getMenuPermission(user));
    }
}
