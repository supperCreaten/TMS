package com.tms.system.system.domain.dto;

import com.tms.common.core.domain.BaseEntity;
import com.tms.system.system.domain.OrgScopedQuery;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 岗位列表查询参数
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class SysPostQuery extends BaseEntity implements OrgScopedQuery {
    private static final long serialVersionUID = 1L;

    /** 岗位编码 */
    private String postCode;

    /** 岗位名称 */
    private String postName;

    /** 部门ID */
    private Long deptId;

    /** 状态（0正常 1停用） */
    private String status;

    /** 组织类型。平台内部只按类型查；客户、承运商再按 companyId */
    private String companyType;

    /** 所属公司 ID。客户、承运商查询时使用；平台内部不需要 */
    private Long companyId;
}
