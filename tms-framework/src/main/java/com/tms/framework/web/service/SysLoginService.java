package com.tms.framework.web.service;

import com.tms.common.config.TmsConfig;
import com.tms.common.constant.Constants;
import com.tms.common.constant.UserConstants;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.core.service.ISysLoginService;
import com.tms.common.exception.ServiceException;
import com.tms.common.exception.user.BlackListException;
import com.tms.common.exception.user.UserPasswordNotMatchException;
import com.tms.common.exception.user.UserPasswordRetryLimitExceedException;
import com.tms.common.utils.DateUtils;
import com.tms.common.utils.MessageUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.ip.IpUtils;
import com.tms.framework.manager.AsyncManager;
import com.tms.framework.manager.factory.AsyncFactory;
import com.tms.system.system.domain.dto.SysUserQuery;
import com.tms.system.system.domain.enums.UserAccountType;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.ISysUserService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * 登录：web 按账号，app 按手机号；统一校验存在性与密码。
 *
 * @author tms
 */
@Component
public class SysLoginService implements ISysLoginService {
    private static final String CLIENT_APP = "app";
    private static final String CLIENT_WEB = "web";

    @Autowired
    private TokenService tokenService;

    @Autowired
    private ISysUserService userService;

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    @Autowired
    private SysPasswordService passwordService;

    @Override
    public String login(String account, String phone, String password, String clientType, HttpServletResponse response) {
        boolean isApp = CLIENT_APP.equals(clientType);
        String resolvedClientType = isApp ? CLIENT_APP : CLIENT_WEB;
        String loginKey = isApp ? phone : account;

        SysUserVo user = resolveAndValidateUser(account, phone, password, resolvedClientType, loginKey);
        LoginUser loginUser = userDetailsService.createLoginUser(user);
        loginUser.setClientType(resolvedClientType);

        String accessToken = tokenService.createToken(loginUser);
        if (response != null && !isApp) {
            tokenService.createRefreshToken(loginUser, response);
        }

        recordLoginInfo(loginUser.getUserId());
        recordLoginLog(loginKey, Constants.LOGIN_SUCCESS, MessageUtils.message("user.login.success"), resolvedClientType);
        return accessToken;
    }

    /**
     * 解析用户并完成参数 / 状态 / 密码校验。
     */
    private SysUserVo resolveAndValidateUser(String account, String phone, String password,
                                             String clientType, String loginKey) {
        if (StringUtils.isEmpty(password)
                || password.length() < UserConstants.PASSWORD_MIN_LENGTH
                || password.length() > UserConstants.PASSWORD_MAX_LENGTH) {
            throw new ServiceException("密码错误");
        }

        SysUserVo user = userService.selectUserForAuth(buildAuthQuery(account, phone, clientType, loginKey));
        if (user == null) {
            recordLoginLog(loginKey, Constants.LOGIN_FAIL, "用户不存在", clientType);
            throw new ServiceException("用户不存在");
        }
        if (StringUtils.equals(user.getAccountType(), UserAccountType.DRIVER.getCode()) && StringUtils.equals(clientType, "web")) {
            throw new ServiceException("司机账号不能登录后台平台");
        }
        userDetailsService.validateUserStatus(user);
        try {
            passwordService.validate(user, password);
        } catch (UserPasswordRetryLimitExceedException e) {
            recordLoginLog(loginKey, Constants.LOGIN_FAIL, e.getMessage(), clientType);
            throw e;
        } catch (UserPasswordNotMatchException e) {
            recordLoginLog(loginKey, Constants.LOGIN_FAIL, "密码错误", clientType);
            throw new ServiceException("密码错误");
        }
        return user;
    }

    private SysUserQuery buildAuthQuery(String account, String phone, String clientType, String loginKey) {
        SysUserQuery query = new SysUserQuery();
        if (CLIENT_APP.equals(clientType)) {
            if (StringUtils.isEmpty(phone) || !phone.matches("^1\\d{10}$")) {
                throw new ServiceException("请输入正确的手机号码");
            }
            query.setPhone(phone);
            return query;
        }
        if (StringUtils.isEmpty(account)
                || account.length() < UserConstants.USERNAME_MIN_LENGTH
                || account.length() > UserConstants.USERNAME_MAX_LENGTH) {
            recordLoginLog(loginKey, Constants.LOGIN_FAIL, MessageUtils.message("user.password.not.match"), clientType);
            throw new ServiceException("请输入正确的登录账号");
        }
        if (IpUtils.isMatchedIp(TmsConfig.getBlackIPList(), IpUtils.getIpAddr())) {
            recordLoginLog(loginKey, Constants.LOGIN_FAIL, MessageUtils.message("login.blocked"), clientType);
            throw new BlackListException();
        }
        query.setAccount(account);
        return query;
    }

    private void recordLoginLog(String username, String status, String message, String clientType) {
        AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, status, message, clientType));
    }

    private void recordLoginInfo(Long userId) {
        userService.updateLoginInfo(userId, IpUtils.getIpAddr(), DateUtils.getNowDate());
    }
}
