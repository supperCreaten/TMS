package com.tms.system.system.domain.dto;

import com.tms.common.core.domain.BaseEntity;
import com.tms.system.system.domain.OrgScopedQuery;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 部门列表查询参数
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class SysDeptQuery extends BaseEntity implements OrgScopedQuery {
    private static final long serialVersionUID = 1L;

    /** 部门名称 */
    private String deptName;

    /** 父部门ID（懒加载时查询直属子级） */
    private Long parentId;

    /**
     * 是否懒加载：true 时只返回指定 parentId 的直属子级（未传 parentId 则返回根节点）
     */
    private Boolean lazy;

    /** 部门状态（0正常 1停用） */
    private String status;

    /** 组织类型。平台内部只按类型查；客户、承运商再按 companyId */
    private String companyType;

    /** 所属公司 ID。客户、承运商查询时使用；平台内部不需要 */
    private Long companyId;
}
