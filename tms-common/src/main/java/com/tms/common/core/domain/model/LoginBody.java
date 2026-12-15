package com.tms.common.core.domain.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 用户登录对象：
 * web 使用 account；app 使用 phone；password / clientType 必填。
 *
 * @author tms
 */
@Data
public class LoginBody
{
    /** 登录账号（web；可能为 AES 密文） */
    private String account;

    /** 手机号（app；可能为 AES 密文） */
    private String phone;

    /** 用户密码（可能为 AES 密文） */
    @NotBlank(message = "密码不能为空")
    private String password;

    /**
     * 客户端类型：web=管理端，app=司机端
     */
    @NotBlank(message = "客户端类型不能为空")
    private String clientType;

}
