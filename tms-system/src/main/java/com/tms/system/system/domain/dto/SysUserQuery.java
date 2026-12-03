package com.tms.system.system.domain.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.tms.common.core.domain.BaseEntity;
import com.tms.system.system.domain.OrgScopedQuery;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 用户列表查询参数
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class SysUserQuery extends BaseEntity implements OrgScopedQuery {
    private static final long serialVersionUID = 1L;

    /** 用户ID */
    private Long userId;

    /** 登录账号 */
    @JsonAlias({ "userName", "account" })
    private String account;

    /** 登录账号（兼容旧查询字段） */
    private String userName;

    /** 昵称 */
    private String nickName;

    /** 手机号码 */
    @JsonAlias({ "phone", "phonenumber" })
    private String phonenumber;

    /** 部门ID（含下级） */
    private String deptId;

    /** 组织类型。平台内部只按类型查；客户、承运商再按 companyId */
    private String companyType;

    /** 所属公司 ID。客户、承运商查询时使用；平台内部不需要 */
    private Long companyId;

    /** 账号状态（0启用 1禁用） */
    private String status;

    /** 角色ID（已分配用户查询） */
    private Long roleId;

    /** 员工工号 */
    private String employeeNo;

    /** 学历 */
    private String education;

    /** 身份证号 */
    private String idCard;
}
