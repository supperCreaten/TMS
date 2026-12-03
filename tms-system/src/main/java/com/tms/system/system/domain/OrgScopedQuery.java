package com.tms.system.system.domain;

/**
 * 带公司隔离条件的查询参数。非平台账号查询时由 {@link com.tms.system.system.service.OrgAccessService#applyQuery} 注入。
 */
public interface OrgScopedQuery {

    void setCompanyType(String companyType);

    void setCompanyId(Long companyId);
}
