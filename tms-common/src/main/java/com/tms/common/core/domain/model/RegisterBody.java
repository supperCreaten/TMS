package com.tms.common.core.domain.model;

import com.tms.common.constant.UserConstants;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 用户注册对象（明文校验；密码由 Controller 解密后再校验）
 * 登录账号固定使用手机号；注册身份固定为社会司机。
 *
 * @author tms
 */
@Data
public class RegisterBody
{
    /** 用户密码 */
    @NotBlank(message = "用户密码不能为空")
    @Size(
            min = UserConstants.PASSWORD_MIN_LENGTH,
            max = UserConstants.PASSWORD_MAX_LENGTH,
            message = "密码长度必须在5到20个字符之间")
    private String password;

    /** 手机号（同时作为登录账号） */
    @NotBlank(message = "手机号不能为空")
    @Pattern(regexp = "^1\\d{10}$", message = "手机号格式不正确")
    private String phone;

    /** 身份证号 */
    @NotBlank(message = "身份证号不能为空")
    @Pattern(regexp = "^(\\d{15}|\\d{17}[\\dXx])$", message = "身份证号格式不正确")
    private String idCard;

    /** 邮箱（选填） */
    @Email(message = "邮箱格式不正确")
    private String email;

    /** 性别 */
    @NotBlank(message = "性别不能为空")
    @Pattern(regexp = "^[男女]$", message = "性别只能选择男或女")
    private String sex;
}
