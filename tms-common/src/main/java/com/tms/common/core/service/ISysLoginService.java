package com.tms.common.core.service;

import jakarta.servlet.http.HttpServletResponse;

/**
 * 登录服务。web 传 account，app 传 phone。
 *
 * @author tms
 */
public interface ISysLoginService
{
    /**
     * 登录并返回 accessToken；web 额外写入 refreshToken Cookie。
     *
     * @param account    web 登录账号，app 传 null
     * @param phone      app 登录手机号，web 传 null
     * @param password   明文密码
     * @param clientType web / app
     * @param response   用于写入 refreshToken（仅 web）
     */
    String login(String account, String phone, String password, String clientType, HttpServletResponse response);
}
