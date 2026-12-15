package com.tms.system.system.domain.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.tms.common.core.domain.BaseEntity;
import com.tms.common.xss.Xss;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 用户新增/修改参数。手机号、账号必填，密码仅新增必填。
 * 平台内部用户必填部门和岗位；客户、承运商用户必填所属公司。
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class SysUserSaveReq extends BaseEntity {
    private static final long serialVersionUID = 1L;

    /** 新增校验组 */
    public interface Create {
    }

    /** 修改校验组 */
    public interface Update {
    }

    /** 用户ID（修改时必填） */
    @NotNull(message = "用户ID不能为空", groups = Update.class)
    private Long userId;

    /** 归属部门。平台内部必填，客户和承运商用户留空 */
    private String deptId;

    /** 部门名称。与 deptId 一起提交，落库以 deptId 为准 */
    private String deptName;

    /** 组织类型（platform 平台内部 customer 客户 carrier 承运商） */
    private String companyType;
    /** 账号类型（staff 后台 driver 司机） */
    @NotBlank(message = "账号类型不能为空")
    private String accountType;
    /** 所属公司 ID。客户为 customerId，承运商为 carrierId */
    private Long companyId;

    /** 为 true 时更新组织类型、公司、部门和岗位，避免资料修改把公司清空 */
    private Boolean orgSpecified;

    /** 手机号码 */
    @NotBlank(message = "手机号码不能为空")
    @Pattern(regexp = "^1\\d{10}$", message = "请输入正确的手机号码")
    private String phone;

    /** 邮箱 */
    @Email(message = "邮箱格式不正确")
    @Size(max = 50, message = "邮箱长度不能超过50个字符")
    private String email;

    /** 登录账号 */
    @Xss(message = "用户账号不能包含脚本字符")
    @NotBlank(message = "账号不能为空")
    @Size(max = 30, message = "用户账号长度不能超过30个字符")
    @JsonAlias({ "account" })
    private String account;

    /** 用户姓名（展示用，对应 sys_user.user_name） */
    @Xss(message = "用户名称不能包含脚本字符")
    @Size(max = 30, message = "用户名称长度不能超过30个字符")
    private String userName;

    /** 用户密码（新增必填，修改留空则不改） */
    @NotBlank(message = "用户密码不能为空", groups = Create.class)
    @Size(min = 6, max = 20, message = "密码长度必须在6到20个字符之间")
    private String password;

    /** 用户性别 */
    private String sex;

    /** 账号状态（0启用 1禁用） */
    private String status;

    /** 岗位。平台内部必填，客户和承运商用户留空 */
    private String postId;

    /** 角色组 */
    private Long[] roleIds;

    /** 年龄（服务端补默认值） */
    private Integer age;

    /** 地址（服务端补默认值） */
    private String address;

    /** 用户编码 */
    private String userCode;

    /** 学历 */
    private String education;

    /** 身份证号 */
    private String idCard;

    /** 手机号密文（服务端生成） */
    private String phoneCipher;

    /** 手机号密钥（服务端生成） */
    private String phoneSecretKey;

    /** 身份证密文（服务端生成） */
    private String idCardCipher;

    /** 身份证密钥（服务端生成） */
    private String idCardSecretKey;
}
